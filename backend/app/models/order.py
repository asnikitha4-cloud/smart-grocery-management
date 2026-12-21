import json


def serialize_order(connection, row):
	order = dict(row)
	try:
		order['delivery_address'] = json.loads(order['delivery_address'])
	except (TypeError, json.JSONDecodeError):
		pass
	order['items'] = [dict(item) for item in connection.execute(
		' SELECT product_id, product_name AS name, unit_price AS price, quantity'
		' FROM order_items WHERE order_id = ? ORDER BY product_name',
		(order['id'],),
	)]
	return order
