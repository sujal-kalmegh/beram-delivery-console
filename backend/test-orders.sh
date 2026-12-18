#!/usr/bin/env bash
API=${API:-localhost:4000}
H="Content-Type: application/json"

login() {
  curl -s -X POST $API/auth/login -H "$H" -d "{\"email\":\"$1\",\"password\":\"$2\"}" | jq -r .token
}
ADMIN=$(login admin@demo.com 'Admin@123')
RIDER=$(login rider1@demo.com 'Rider@123')
[ -z "$ADMIN" ] || [ "$ADMIN" = "null" ] && { echo "admin login failed"; exit 1; }

BODY='{"store_id":1,"customer_name":"Test","customer_lat":21.15,"customer_lng":79.09,"amount":499}'
req() { # label expected method path [token] [body]
  code=$(curl -s -o /tmp/resp.json -w "%{http_code}" -X "$3" "$API$4" -H "$H" ${5:+-H "Authorization: Bearer $5"} ${6:+-d "$6"})
  [ "$code" = "$2" ] && r=PASS || r=FAIL
  echo "$r  $1 (expected $2, got $code)"
}

req "create valid order"        201 POST /orders "$ADMIN" "$BODY"
N=$(jq -r .id /tmp/resp.json)
req "bad latitude"              400 POST /orders "$ADMIN" '{"store_id":1,"customer_name":"T","customer_lat":200,"customer_lng":79,"amount":5}'
req "unknown store"             400 POST /orders "$ADMIN" '{"store_id":999,"customer_name":"T","customer_lat":21,"customer_lng":79,"amount":5}'
req "rider creates order"       403 POST /orders "$RIDER" "$BODY"
req "no token"                  401 GET  /orders
req "accept"                    200 POST /orders/$N/accept "$ADMIN"
req "accept again"              409 POST /orders/$N/accept "$ADMIN"
req "skip to delivered"         409 PATCH /orders/$N/status "$ADMIN" '{"status":"delivered"}'
req "admin sets rider_assigned" 403 PATCH /orders/$N/status "$ADMIN" '{"status":"rider_assigned"}'
req "cancel accepted"           200 POST /orders/$N/cancel "$ADMIN"
req "cancel again"              409 POST /orders/$N/cancel "$ADMIN"
P=$(curl -s "$API/orders?status=picked_up&limit=1" -H "Authorization: Bearer $ADMIN" | jq -r '.orders[0].id')
req "cancel picked_up order"    409 POST /orders/$P/cancel "$ADMIN"
req "rider lists all orders"    403 GET  /orders "$RIDER"
req "rider lists own orders"    200 GET  /orders/mine "$RIDER"