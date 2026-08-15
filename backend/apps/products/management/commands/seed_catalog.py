from django.core.management.base import BaseCommand
from products.models import Category, Brand, Size, Color, Product, ProductVariant

class Command(BaseCommand):
    help = 'Seeds initial categories, sizes, colors, brands, and sample Men\'s Wear products with variants'

    def handle(self, *args, **options):
        # 1. Categories
        categories = [
            'Shirts', 'T-Shirts', 'Jeans', 'Trousers', 'Formal Wear',
            'Casual Wear', 'Jackets', 'Blazers', 'Shorts', 'Innerwear',
            'Accessories', 'Belts', 'Wallets', 'Caps', 'Shoes'
        ]
        cat_objs = {}
        for cat_name in categories:
            c, _ = Category.objects.get_or_create(name=cat_name)
            cat_objs[cat_name] = c

        # 2. Sizes
        sizes_data = [
            ('XS', 1), ('S', 2), ('M', 3), ('L', 4),
            ('XL', 5), ('XXL', 6), ('XXXL', 7)
        ]
        size_objs = {}
        for sname, order in sizes_data:
            s, _ = Size.objects.get_or_create(name=sname, defaults={'sort_order': order})
            size_objs[sname] = s

        # 3. Colors
        colors_data = [
            ('Black', '#000000'), ('White', '#FFFFFF'), ('Blue', '#1E40AF'),
            ('Navy', '#0F172A'), ('Grey', '#475569'), ('Red', '#991B1B'),
            ('Green', '#166534'), ('Brown', '#78350F')
        ]
        color_objs = {}
        for cname, hex_c in colors_data:
            col, _ = Color.objects.get_or_create(name=cname, defaults={'hex_code': hex_c})
            color_objs[cname] = col

        # 4. Brands
        brands = ['Allen Solly', 'Peter England', 'Louis Philippe', 'Van Heusen', 'Levis', 'Raymond', 'Zara Men']
        brand_objs = {}
        for bname in brands:
            b, _ = Brand.objects.get_or_create(name=bname)
            brand_objs[bname] = b

        # 5. Sample Products & Variants
        sample_products = [
            {
                'name': 'Premium Cotton Slim Fit Shirt',
                'sku': 'SHIRT-COTTON-001',
                'barcode': '890123456701',
                'category': cat_objs['Shirts'],
                'brand': brand_objs['Peter England'],
                'mrp': 1999.00,
                'purchase_price': 850.00,
                'selling_price': 1499.00,
                'gst_percent': 5.00,
                'min_stock_level': 8,
                'variants': [
                    ('M', 'Navy', 12, '890123456701-M-NAV'),
                    ('L', 'Navy', 10, '890123456701-L-NAV'),
                    ('XL', 'Navy', 6, '890123456701-XL-NAV'),
                    ('M', 'White', 15, '890123456701-M-WHT'),
                    ('L', 'White', 8, '890123456701-L-WHT'),
                ]
            },
            {
                'name': 'Classic Polo Collar T-Shirt',
                'sku': 'TSHIRT-POLO-002',
                'barcode': '890123456702',
                'category': cat_objs['T-Shirts'],
                'brand': brand_objs['Allen Solly'],
                'mrp': 1299.00,
                'purchase_price': 450.00,
                'selling_price': 999.00,
                'gst_percent': 5.00,
                'min_stock_level': 10,
                'variants': [
                    ('S', 'Black', 10, '890123456702-S-BLK'),
                    ('M', 'Black', 18, '890123456702-M-BLK'),
                    ('L', 'Black', 14, '890123456702-L-BLK'),
                    ('M', 'Blue', 12, '890123456702-M-BLU'),
                    ('L', 'Blue', 9, '890123456702-L-BLU'),
                ]
            },
            {
                'name': 'Stretchable Slim Fit Denim Jeans',
                'sku': 'JEANS-DENIM-003',
                'barcode': '890123456703',
                'category': cat_objs['Jeans'],
                'brand': brand_objs['Levis'],
                'mrp': 3499.00,
                'purchase_price': 1600.00,
                'selling_price': 2799.00,
                'gst_percent': 12.00,
                'min_stock_level': 5,
                'variants': [
                    ('M', 'Blue', 8, '890123456703-30-BLU'),
                    ('L', 'Blue', 11, '890123456703-32-BLU'),
                    ('XL', 'Blue', 7, '890123456703-34-BLU'),
                ]
            },
            {
                'name': 'Italian Fit Formal Blazer',
                'sku': 'BLAZER-FORMAL-004',
                'barcode': '890123456704',
                'category': cat_objs['Blazers'],
                'brand': brand_objs['Raymond'],
                'mrp': 7999.00,
                'purchase_price': 3800.00,
                'selling_price': 6499.00,
                'gst_percent': 12.00,
                'min_stock_level': 3,
                'variants': [
                    ('M', 'Black', 4, '890123456704-M-BLK'),
                    ('L', 'Black', 5, '890123456704-L-BLK'),
                    ('XL', 'Grey', 3, '890123456704-XL-GRY'),
                ]
            }
        ]

        for pdata in sample_products:
            variants_info = pdata.pop('variants')
            product, created = Product.objects.get_or_create(sku=pdata['sku'], defaults=pdata)
            if created:
                self.stdout.write(self.style.SUCCESS(f"Created Product: {product.name}"))

            for s_name, c_name, stock, v_barcode in variants_info:
                ProductVariant.objects.get_or_create(
                    product=product,
                    size=size_objs[s_name],
                    color=color_objs[c_name],
                    defaults={
                        'sku': f"{product.sku}-{s_name}-{c_name[:3].upper()}",
                        'barcode': v_barcode,
                        'stock_quantity': stock,
                        'purchase_price': product.purchase_price,
                        'selling_price': product.selling_price,
                    }
                )

        self.stdout.write(self.style.SUCCESS("Catalog seeded successfully!"))
