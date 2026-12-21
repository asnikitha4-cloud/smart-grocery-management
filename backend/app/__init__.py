from flask import Flask, jsonify

from config import Config
from app.database import close_db, init_db
from app.routes.admin import admin_bp
from app.routes.customers import customers_bp
from app.routes.orders import orders_bp
from app.routes.products import products_bp


def create_app(test_config=None):
        app = Flask(__name__)
        app.config.from_object(Config)
        if test_config:
                app.config.update(test_config)

        init_db(app)
        app.teardown_appcontext(close_db)
        app.register_blueprint(products_bp, url_prefix='/api')
        app.register_blueprint(orders_bp, url_prefix='/api')
        app.register_blueprint(admin_bp, url_prefix='/api/admin')
        app.register_blueprint(customers_bp, url_prefix='/api')

        @app.get('/api/health')
        def health():
                return jsonify({'status': 'ok'})

        return app