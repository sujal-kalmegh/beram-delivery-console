#!/usr/bin/env bash
API=${API:-localhost:4000}
H="Content-Type: application/json"
ADMIN=$(curl -s -X POST $API/auth/login -H "$H" -d '{"email":"admin@demo.com","password":"Admin@123"}' | jq -r .token)
AUTH="Authorization: Bearer $ADMIN"
BODY='{"store_id":1,"customer_name":"Sim Test","customer_lat":21.15,"customer_lng":79.09,"amount":499}'

ID=$(curl -s -X POST $API/orders -H "$H" -H "$AUTH" -d "$BODY" | jq -r .id)
curl -s -o /dev/null -X POST $API/orders/$ID/accept -H "$AUTH"
echo "order $ID accepted"

for i in $(seq 1 90); do
  O=$(curl -s $API/orders/$ID -H "$AUTH")
  STATUS=$(echo "$O" | jq -r .status)
  RID=$(echo "$O" | jq -r .rider_id)
  POS=$(curl -s $API/riders -H "$AUTH" | jq -c --argjson id "${RID:-0}" '.[] | select(.id==$id) | {lat,lng}')
  echo "$i  $STATUS  rider=$RID  $POS"
  [ "$STATUS" = "delivered" ] && { echo "DONE"; exit 0; }
  sleep 2
done
echo "not delivered in time"; exit 1