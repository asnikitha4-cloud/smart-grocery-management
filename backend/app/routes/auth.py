from functools import wraps
from hmac import compare_digest

from flask import current_app, jsonify, request


def require_admin(handler):
	@wraps(handler)
	def wrapped(*args, **kwargs):
		configured_token = current_app.config.get('ADMIN_API_TOKEN', '')
		if not configured_token:
			return jsonify({'error': 'admin_auth_not_configured', 'message': 'Set ADMIN_API_TOKEN on the backend.'}), 503

		authorization = request.headers.get('Authorization', '')
		provided_token = authorization[7:].strip() if authorization.lower().startswith('bearer ') else ''
		if not provided_token or not compare_digest(provided_token, configured_token):
			return jsonify({'error': 'admin_access_required', 'message': 'Admin credentials are required.'}), 401
		return handler(*args, **kwargs)

	return wrapped
