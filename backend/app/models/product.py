def stock_status(stock_quantity, low_stock_threshold):
	if stock_quantity <= 0:
		return 'Out of Stock'
	if stock_quantity <= low_stock_threshold:
		return 'Low Stock'
	return 'In Stock'


def serialize_product(row):
	product = dict(row)
	product['stock_status'] = stock_status(product['stock_quantity'], product['low_stock_threshold'])
	return product
