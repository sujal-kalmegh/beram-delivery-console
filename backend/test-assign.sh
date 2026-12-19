#!/usr/bin/env bash
API=${API:-localhost:4000}
H="Content-Type: application/json"
ADMIN=$(curl -s -X POST $API/auth/login -H "$H" -d '{"email":"admin@demo.com","password":"Admin@123"}' | jq -r .token)
AUTH="Authorization: Bearer $ADMIN"
BODY='{"store_id":1,"customer_name":"Test","customer_lat":21.15,"customer_lng":79.09,"amount":499}'

echo "== riders before"
curl -s $API/riders -H "$AUTH" | jq -c '.[] | {id,name,active_orders}'

IDS=()
for i in $(seq 1 8); do
  IDS+=($(curl -s -X POST $API/orders -H "$H" -H "$AUTH" -d "$BODY" | jq -r .id))
done

echo "== accepting 8 orders at the same time"
for id in "${IDS[@]}"; do
  curl -s -o /dev/null -X POST $API/orders/$id/accept -H "$AUTH" &
done
wait

for id in "${IDS[@]}"; do
  curl -s $API/orders/$id -H "$AUTH" | jq -c '{id,status,rider_name}'
done

echo "== riders after"
RIDERS=$(curl -s $API/riders -H "$AUTH")
echo "$RIDERS" | jq -c '.[] | {id,name,active_orders}'
echo "max active per rider: $(echo "$RIDERS" | jq 'map(.active_orders) | max') (must be <= 2)"