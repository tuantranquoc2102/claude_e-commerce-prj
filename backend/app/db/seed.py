import os
import time

from sqlalchemy import text
from sqlalchemy.exc import OperationalError

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import Base, SessionLocal, engine
from app.models.cart import Cart
from app.models.category import Category
from app.models.faq import FAQCategory, FAQItem
from app.models.page import Page
from app.models.product import Product, ProductType
from app.models.site_setting import SiteSetting
from app.models.tag import Tag
from app.models.user import User


DEFAULT_HOME = {
    "sections": [
        {
            "id": "hero",
            "kind": "hero",
            "enabled": True,
            "config": {
                "eyebrow": "Feng Shui Water Element",
                "title": "Where the tide\nmeets your style.",
                "subtitle": "Hand-curated physical goods and premium digital assets, designed in the navy-and-silver palette of the Water element for harmony and prosperity.",
                "primary_cta_label": "Shop the collection",
                "primary_cta_url": "/products",
                "secondary_cta_label": "Explore digital",
                "secondary_cta_url": "/products?type=digital",
            },
        },
        {
            "id": "value-props",
            "kind": "value-props",
            "enabled": True,
            "config": {
                "items": [
                    {"icon": "package", "title": "Physical goods", "description": "Hand-finished pieces, shipped worldwide."},
                    {"icon": "download", "title": "Instant downloads", "description": "Digital assets delivered the moment you pay."},
                    {"icon": "shield", "title": "Secure payments", "description": "PayPal, MOMO, and bank QR - we never see your card."},
                ]
            },
        },
        {"id": "featured", "kind": "featured-slider", "enabled": True, "config": {}},
        {"id": "best-sellers", "kind": "best-sellers", "enabled": True, "config": {"limit": 10}},
        {
            "id": "categories",
            "kind": "categories",
            "enabled": True,
            "config": {"title": "Shop by category", "subtitle": "Find your tide."},
        },
        {
            "id": "promo",
            "kind": "promo-banner",
            "enabled": True,
            "config": {
                "eyebrow": "Limited offer",
                "title": "Flow with the new collection",
                "subtitle": "Free worldwide shipping on physical orders over $99 this month.",
                "cta_label": "Browse new arrivals",
                "cta_url": "/products?type=physical",
                "image_url": "https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=1600",
            },
        },
        {
            "id": "testimonials",
            "kind": "testimonials",
            "enabled": True,
            "config": {
                "title": "Loved by our customers",
                "subtitle": "What buyers are saying about their pieces.",
                "items": [
                    {"name": "Linh Tran", "role": "Designer · Hanoi", "quote": "The Navy UI Kit is gorgeous. Saved me weeks of work on a feng-shui themed app.", "avatar_url": "https://i.pravatar.cc/120?img=47", "rating": 5},
                    {"name": "Marco Rossi", "role": "Architect · Milan", "quote": "Bought the silver wave pendant as a gift. Quality and packaging are top-tier.", "avatar_url": "https://i.pravatar.cc/120?img=68", "rating": 5},
                    {"name": "Ngoc Pham", "role": "Yoga teacher · Saigon", "quote": "The ocean sounds pack is my new daily ritual. Calms the studio instantly.", "avatar_url": "https://i.pravatar.cc/120?img=32", "rating": 5},
                ],
            },
        },
        {
            "id": "latest",
            "kind": "latest-products",
            "enabled": True,
            "config": {"title": "Latest arrivals", "subtitle": "Fresh tides from our collection.", "limit": 8},
        },
        {
            "id": "newsletter",
            "kind": "newsletter",
            "enabled": True,
            "config": {
                "title": "Catch the next wave",
                "subtitle": "Drops, restocks and feng-shui notes - in your inbox once a month. No spam.",
                "placeholder": "you@example.com",
                "button_label": "Subscribe",
            },
        },
    ]
}


DEFAULT_FOOTER = {
    "columns_count": 4,
    "columns": [
        {
            "title": "Ocean Store",
            "kind": "text",
            "content": "Curated physical and digital goods designed in harmony with the Water element.",
            "links": [],
            "social": [],
            "map_embed": "",
        },
        {
            "title": "Shop",
            "kind": "links",
            "content": "",
            "links": [
                {"label": "All products", "url": "/products"},
                {"label": "Physical", "url": "/products?type=physical"},
                {"label": "Digital", "url": "/products?type=digital"},
            ],
            "social": [],
            "map_embed": "",
        },
        {
            "title": "Account",
            "kind": "links",
            "content": "",
            "links": [
                {"label": "Sign in", "url": "/login"},
                {"label": "Create account", "url": "/register"},
                {"label": "My orders", "url": "/orders"},
            ],
            "social": [],
            "map_embed": "",
        },
        {
            "title": "Follow us",
            "kind": "social",
            "content": "",
            "links": [],
            "social": [
                {"platform": "facebook", "url": "https://facebook.com", "label": "Facebook"},
                {"platform": "instagram", "url": "https://instagram.com", "label": "Instagram"},
                {"platform": "email", "url": "mailto:hello@oceanstore.com", "label": "Email us"},
            ],
            "map_embed": "",
        },
    ],
    "bottom_text": "© Ocean Store - Tide-balanced design.",
}


def migrate_schema() -> None:
    with engine.begin() as conn:
        col = conn.execute(
            text(
                "SELECT 1 FROM information_schema.columns "
                "WHERE table_name='products' AND column_name='images'"
            )
        ).fetchone()
        if not col:
            conn.execute(
                text(
                    "ALTER TABLE products ADD COLUMN images JSONB NOT NULL DEFAULT '[]'::jsonb"
                )
            )
            print("[migrate] Added products.images column")
        conn.execute(
            text(
                "UPDATE products SET images = jsonb_build_array(image_url) "
                "WHERE jsonb_array_length(images) = 0 AND coalesce(image_url, '') <> ''"
            )
        )

        feat = conn.execute(
            text(
                "SELECT 1 FROM information_schema.columns "
                "WHERE table_name='products' AND column_name='is_featured'"
            )
        ).fetchone()
        if not feat:
            conn.execute(
                text(
                    "ALTER TABLE products ADD COLUMN is_featured BOOLEAN NOT NULL DEFAULT false"
                )
            )
            print("[migrate] Added products.is_featured column")

        pm = conn.execute(
            text(
                "SELECT 1 FROM information_schema.columns "
                "WHERE table_name='orders' AND column_name='payment_method'"
            )
        ).fetchone()
        if not pm:
            conn.execute(
                text(
                    "ALTER TABLE orders ADD COLUMN payment_method VARCHAR(20) NOT NULL DEFAULT 'paypal'"
                )
            )
            conn.execute(
                text("ALTER TABLE orders ADD COLUMN payment_ref VARCHAR(255)")
            )
            conn.execute(
                text("CREATE INDEX IF NOT EXISTS ix_orders_payment_ref ON orders(payment_ref)")
            )
            print("[migrate] Added orders.payment_method + payment_ref columns")

        for tbl in ("products", "categories", "tags", "pages", "faq_categories", "faq_items"):
            has_col = conn.execute(
                text(
                    "SELECT 1 FROM information_schema.columns "
                    f"WHERE table_name='{tbl}' AND column_name='translations'"
                )
            ).fetchone()
            if not has_col:
                conn.execute(
                    text(
                        f"ALTER TABLE {tbl} ADD COLUMN translations JSONB NOT NULL DEFAULT '{{}}'::jsonb"
                    )
                )
                print(f"[migrate] Added {tbl}.translations column")

        cat_parent = conn.execute(
            text(
                "SELECT 1 FROM information_schema.columns "
                "WHERE table_name='categories' AND column_name='parent_id'"
            )
        ).fetchone()
        if not cat_parent:
            conn.execute(text("ALTER TABLE categories ADD COLUMN parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL"))
            conn.execute(text("CREATE INDEX IF NOT EXISTS ix_categories_parent_id ON categories(parent_id)"))
            print("[migrate] Added categories.parent_id column")
        cat_position = conn.execute(
            text(
                "SELECT 1 FROM information_schema.columns "
                "WHERE table_name='categories' AND column_name='position'"
            )
        ).fetchone()
        if not cat_position:
            conn.execute(text("ALTER TABLE categories ADD COLUMN position INTEGER NOT NULL DEFAULT 0"))
            print("[migrate] Added categories.position column")

        user_extra = (
            ("phone", "VARCHAR(40) NOT NULL DEFAULT ''"),
            ("avatar_url", "VARCHAR(500) NOT NULL DEFAULT ''"),
            ("bio", "TEXT NOT NULL DEFAULT ''"),
            ("locale", "VARCHAR(10) NOT NULL DEFAULT 'en'"),
            ("accept_marketing", "BOOLEAN NOT NULL DEFAULT false"),
            ("accept_order_emails", "BOOLEAN NOT NULL DEFAULT true"),
            ("email_verified_at", "TIMESTAMPTZ"),
            ("phone_verified_at", "TIMESTAMPTZ"),
        )
        for col, ddl in user_extra:
            has_col = conn.execute(
                text(
                    "SELECT 1 FROM information_schema.columns "
                    f"WHERE table_name='users' AND column_name='{col}'"
                )
            ).fetchone()
            if not has_col:
                conn.execute(text(f"ALTER TABLE users ADD COLUMN {col} {ddl}"))
                print(f"[migrate] Added users.{col} column")


VI_PRODUCTS: dict[str, dict[str, str]] = {
    "aqua-pearl-bracelet": {
        "name": "Vòng tay Ngọc trai Đại dương",
        "description": "Vòng tay thủ công với ngọc trai biển sâu và điểm nhấn bạc - cân bằng phong thủy cho mệnh Thủy.",
    },
    "navy-linen-throw": {
        "name": "Khăn trải Linen Navy",
        "description": "Khăn trải bằng vải linen xanh navy cao cấp. Mềm mại, thoáng khí và họa tiết lấy cảm hứng từ thủy triều.",
    },
    "tidewater-ceramic-mug": {
        "name": "Ly sứ Sóng nước",
        "description": "Ly sứ tráng men thủ công màu xanh đại dương sâu với viền bạc. Dung tích 350ml.",
    },
    "silver-wave-pendant": {
        "name": "Mặt dây Sóng Bạc",
        "description": "Mặt dây bạc 925 hình con sóng vỗ. Đi kèm dây chuyền 45cm.",
    },
    "ocean-sounds-audio-pack": {
        "name": "Bộ âm thanh Đại dương",
        "description": "10 bản nhạc môi trường biển chất lượng cao 30 phút - hoàn hảo cho thư giãn hoặc tập trung. Định dạng FLAC lossless.",
    },
    "feng-shui-water-ebook": {
        "name": "eBook Phong thủy Mệnh Thủy",
        "description": "Sách hướng dẫn 180 trang về việc khai thác Mệnh Thủy mang lại hài hòa, thịnh vượng và sáng tạo.",
    },
    "navy-ui-kit-figma": {
        "name": "Bộ UI Kit Navy (Figma)",
        "description": "Bộ Figma UI kit cao cấp với hơn 200 components theo bảng màu phong thủy Navy/Bạc.",
    },
    "wallpaper-ocean-vol-1": {
        "name": "Bộ sưu tập Wallpaper - Đại dương Vol.1",
        "description": "30 wallpaper độ phân giải cao (4K) chủ đề đại dương và nước cho desktop & mobile.",
    },
}

VI_CATEGORIES: dict[str, dict[str, str]] = {
    "jewelry": {"name": "Trang sức", "description": "Phụ kiện thủ công với họa tiết lấy cảm hứng từ đại dương."},
    "home-living": {"name": "Nhà cửa & Đời sống", "description": "Những món đồ tĩnh tại mang thủy triều vào không gian của bạn."},
    "audio": {"name": "Âm thanh", "description": "Soundscape và nhạc môi trường cho tập trung và nghỉ ngơi."},
    "ebooks": {"name": "Sách điện tử", "description": "Đọc về phong thủy, thiết kế và mệnh Thủy."},
    "design-assets": {"name": "Tài nguyên thiết kế", "description": "UI kits, wallpaper và tài liệu sáng tạo có thể tải về."},
}

VI_TAGS: dict[str, dict[str, str]] = {
    "navy": {"name": "Xanh navy"},
    "silver": {"name": "Bạc"},
    "feng-shui": {"name": "Phong thủy"},
    "ocean": {"name": "Đại dương"},
    "minimalist": {"name": "Tối giản"},
    "premium": {"name": "Cao cấp"},
    "best-seller": {"name": "Bán chạy"},
    "new": {"name": "Mới"},
    "handmade": {"name": "Thủ công"},
    "digital": {"name": "Kỹ thuật số"},
}

VI_PAGES: dict[str, dict[str, str]] = {
    "about": {
        "title": "Giới thiệu",
        "content": "<h2>Về Ocean Store</h2><p>Chúng tôi tuyển chọn các sản phẩm vật lý và kỹ thuật số được thiết kế hài hòa với mệnh Thủy.</p>",
    },
    "our-story": {
        "title": "Câu chuyện của chúng tôi",
        "content": "<p>Được sáng lập bởi những người yêu thủy triều và yêu thiết kế...</p>",
    },
    "team": {
        "title": "Đội ngũ",
        "content": "<p>Một đội nhỏ đam mê bảng màu Navy + Bạc.</p>",
    },
    "help": {"title": "Trợ giúp", "content": "<p>Cần hỗ trợ?</p>"},
    "faq": {
        "title": "Câu hỏi thường gặp",
        "content": "<h3>Câu hỏi thường gặp</h3><p><strong>Vận chuyển bao lâu?</strong> 3-7 ngày làm việc.</p>",
    },
    "shipping": {
        "title": "Chính sách vận chuyển",
        "content": "<p>Chúng tôi giao hàng toàn cầu qua các đơn vị vận chuyển có theo dõi.</p>",
    },
    "contact": {
        "title": "Liên hệ",
        "content": "<p>Liên hệ chúng tôi tại hello@oceanstore.com</p>",
    },
    "privacy": {
        "title": "Chính sách bảo mật",
        "content": "<p>Chúng tôi tôn trọng quyền riêng tư của bạn. Xem chính sách đầy đủ bên dưới...</p>",
    },
}

VI_FAQ_CATEGORIES: dict[str, dict[str, str]] = {
    "orders": {"name": "Đơn hàng & Thanh toán", "description": "Câu hỏi thường gặp về đặt hàng và thanh toán."},
    "shipping": {"name": "Vận chuyển", "description": "Thời gian giao hàng, khu vực và theo dõi đơn hàng."},
    "downloads": {"name": "Tải sản phẩm số", "description": "Truy cập file, điều khoản bản quyền, tải lại."},
    "returns": {"name": "Đổi trả & Hoàn tiền", "description": "Thời gian đổi trả và quy trình hoàn tiền."},
}

VI_FAQ_ITEMS: dict[str, dict[str, str]] = {
    "How do I place an order?": {
        "question": "Làm thế nào để đặt hàng?",
        "answer": "<p>Thêm sản phẩm vào giỏ, nhấn <strong>Thanh toán</strong>, rồi chọn phương thức thanh toán (PayPal, MOMO, QR ngân hàng hoặc demo). Đăng nhập hoặc tạo tài khoản nếu chưa có.</p>",
    },
    "Which payment methods do you accept?": {
        "question": "Cửa hàng chấp nhận phương thức thanh toán nào?",
        "answer": "<p>Chúng tôi nhận <strong>PayPal</strong> (sandbox), ví <strong>MOMO</strong>, và <strong>VietQR</strong> chuyển khoản từ mọi app ngân hàng tại Việt Nam.</p>",
    },
    "Can I change or cancel an order after I place it?": {
        "question": "Có thể thay đổi hoặc hủy đơn hàng sau khi đặt không?",
        "answer": "<p>Email cho chúng tôi trong vòng 1 giờ sau khi đặt hàng. Sau đó, đơn hàng vật lý có thể đã được đóng gói; đơn hàng số đã tự động hoàn tất và không hủy được.</p>",
    },
    "How long does shipping take?": {
        "question": "Vận chuyển mất bao lâu?",
        "answer": "<p>Trong nước Việt Nam: 2-4 ngày làm việc. Quốc tế: 7-14 ngày làm việc.</p>",
    },
    "Do you ship internationally?": {
        "question": "Cửa hàng có giao hàng quốc tế không?",
        "answer": "<p>Có - chúng tôi giao hàng đến hầu hết các quốc gia qua đơn vị vận chuyển có theo dõi.</p>",
    },
    "How do I track my order?": {
        "question": "Làm thế nào để theo dõi đơn hàng?",
        "answer": "<p>Bạn sẽ nhận được mã theo dõi qua email khi đơn hàng được giao đi. Bạn cũng có thể xem trạng thái trong trang <a href='/orders'>Đơn hàng của tôi</a>.</p>",
    },
    "Where do I get my digital files?": {
        "question": "Lấy file kỹ thuật số ở đâu?",
        "answer": "<p>Ngay sau khi thanh toán được xác nhận, trang <a href='/orders'>Đơn hàng của tôi</a> sẽ hiển thị nút <strong>Tải xuống</strong> cho mỗi sản phẩm số. Link gắn với tài khoản của bạn.</p>",
    },
    "Can I download a file again later?": {
        "question": "Có thể tải lại file sau này không?",
        "answer": "<p>Có - vào trang Đơn hàng của tôi bất cứ lúc nào. Mỗi link tải được sinh lại theo yêu cầu và có hiệu lực 15 phút.</p>",
    },
    "What's the license on digital products?": {
        "question": "Bản quyền của sản phẩm số như thế nào?",
        "answer": "<p>Sản phẩm số dùng cho mục đích cá nhân. UI kit và template có thể dùng trong dự án thương mại theo file license trong gói.</p>",
    },
    "Can I return a physical product?": {
        "question": "Có thể trả lại sản phẩm vật lý không?",
        "answer": "<p>Có, trong vòng 30 ngày kể từ khi nhận hàng, tình trạng nguyên vẹn. Email cho chúng tôi trước để bắt đầu quy trình.</p>",
    },
    "Are digital products refundable?": {
        "question": "Sản phẩm số có được hoàn tiền không?",
        "answer": "<p>Sản phẩm số là cuối cùng khi đã tải file, trừ trường hợp lỗi kỹ thuật - chúng tôi sẽ luôn xử lý các trường hợp đó.</p>",
    },
}


def _backfill_vi_translations(db) -> None:
    """Idempotently fill `translations.vi` for sample data. Skips rows that
    already have a vi bucket (so admin edits aren't overwritten)."""
    from sqlalchemy.orm.attributes import flag_modified

    def merge_vi(obj, vi_payload):
        if not vi_payload:
            return False
        translations = dict(obj.translations or {})
        if translations.get("vi"):
            return False
        translations["vi"] = vi_payload
        obj.translations = translations
        flag_modified(obj, "translations")
        return True

    counts = {"products": 0, "categories": 0, "tags": 0, "pages": 0, "faq_cats": 0, "faq_items": 0}

    for slug, vi in VI_PRODUCTS.items():
        p = db.query(Product).filter(Product.slug == slug).first()
        if p and merge_vi(p, vi):
            counts["products"] += 1
    for slug, vi in VI_CATEGORIES.items():
        c = db.query(Category).filter(Category.slug == slug).first()
        if c and merge_vi(c, vi):
            counts["categories"] += 1
    for slug, vi in VI_TAGS.items():
        t = db.query(Tag).filter(Tag.slug == slug).first()
        if t and merge_vi(t, vi):
            counts["tags"] += 1
    for slug, vi in VI_PAGES.items():
        pg = db.query(Page).filter(Page.slug == slug).first()
        if pg and merge_vi(pg, vi):
            counts["pages"] += 1
    for slug, vi in VI_FAQ_CATEGORIES.items():
        c = db.query(FAQCategory).filter(FAQCategory.slug == slug).first()
        if c and merge_vi(c, vi):
            counts["faq_cats"] += 1
    for english_q, vi in VI_FAQ_ITEMS.items():
        item = db.query(FAQItem).filter(FAQItem.question == english_q).first()
        if item and merge_vi(item, vi):
            counts["faq_items"] += 1

    if any(counts.values()):
        db.commit()
        summary = ", ".join(f"{k}={v}" for k, v in counts.items() if v)
        print(f"[seed] Backfilled VI translations: {summary}")


def wait_for_db(retries: int = 30, delay: float = 1.0) -> None:
    for _ in range(retries):
        try:
            with engine.connect() as conn:
                conn.execute(__import__("sqlalchemy").text("SELECT 1"))
                return
        except OperationalError:
            time.sleep(delay)
    raise RuntimeError("Database not reachable")


SAMPLE_CATEGORIES = [
    {"name": "Jewelry", "slug": "jewelry", "description": "Handcrafted accessories with ocean-inspired motifs."},
    {"name": "Home & Living", "slug": "home-living", "description": "Calming pieces to bring the tide into your space."},
    {"name": "Audio", "slug": "audio", "description": "Soundscapes and ambient tracks for focus and rest."},
    {"name": "eBooks", "slug": "ebooks", "description": "Reads on feng shui, design, and the Water element."},
    {"name": "Design Assets", "slug": "design-assets", "description": "UI kits, wallpapers, and creative downloads."},
]

SAMPLE_TAGS = [
    "navy", "silver", "feng-shui", "ocean", "minimalist",
    "premium", "best-seller", "new", "handmade", "digital",
]

FEATURED_SLUGS = {
    "silver-wave-pendant",
    "navy-ui-kit-figma",
    "ocean-sounds-audio-pack",
    "navy-linen-throw",
}

PRODUCT_LINKS = {
    "aqua-pearl-bracelet": {"categories": ["jewelry"], "tags": ["handmade", "premium", "feng-shui", "ocean"]},
    "navy-linen-throw": {"categories": ["home-living"], "tags": ["navy", "minimalist", "premium"]},
    "tidewater-ceramic-mug": {"categories": ["home-living"], "tags": ["navy", "handmade", "ocean", "best-seller"]},
    "silver-wave-pendant": {"categories": ["jewelry"], "tags": ["silver", "premium", "feng-shui", "ocean"]},
    "ocean-sounds-audio-pack": {"categories": ["audio", "design-assets"], "tags": ["ocean", "digital", "best-seller"]},
    "feng-shui-water-ebook": {"categories": ["ebooks"], "tags": ["feng-shui", "digital", "new"]},
    "navy-ui-kit-figma": {"categories": ["design-assets"], "tags": ["navy", "minimalist", "digital", "premium"]},
    "wallpaper-ocean-vol-1": {"categories": ["design-assets"], "tags": ["ocean", "navy", "digital", "new"]},
}

SAMPLE_PRODUCTS = [
    {
        "name": "Aqua Pearl Bracelet",
        "slug": "aqua-pearl-bracelet",
        "description": "Hand-crafted bracelet with deep ocean pearls and silver accents - feng shui balanced for the Water element.",
        "type": ProductType.physical,
        "price": 89.00,
        "stock": 25,
        "images": [
            "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=800",
            "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=800",
            "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?w=800",
        ],
    },
    {
        "name": "Navy Linen Throw",
        "slug": "navy-linen-throw",
        "description": "Premium navy linen throw blanket. Soft, breathable, and tide-inspired patterns.",
        "type": ProductType.physical,
        "price": 65.00,
        "stock": 40,
        "images": [
            "https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=800",
            "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=800",
        ],
    },
    {
        "name": "Tidewater Ceramic Mug",
        "slug": "tidewater-ceramic-mug",
        "description": "Hand-glazed ceramic mug in deep ocean blue with silver rim. 350ml capacity.",
        "type": ProductType.physical,
        "price": 28.00,
        "stock": 100,
        "images": [
            "https://images.unsplash.com/photo-1570004111489-e1ed8b1be2bd?w=800",
            "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=800",
            "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?w=800",
        ],
    },
    {
        "name": "Silver Wave Pendant",
        "slug": "silver-wave-pendant",
        "description": "Sterling silver pendant shaped like a cresting wave. Comes with a 45cm chain.",
        "type": ProductType.physical,
        "price": 119.00,
        "stock": 15,
        "images": [
            "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=800",
            "https://images.unsplash.com/photo-1620656798932-902f5b8a8bc7?w=800",
        ],
    },
    {
        "name": "Ocean Sounds Audio Pack",
        "slug": "ocean-sounds-audio-pack",
        "description": "10 high-quality 30-minute ocean ambient tracks - perfect for relaxation or focus. Lossless FLAC.",
        "type": ProductType.digital,
        "price": 19.00,
        "stock": 9999,
        "digital_filename": "ocean-sounds-pack.zip",
        "images": ["https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=800"],
    },
    {
        "name": "Feng Shui Water Element eBook",
        "slug": "feng-shui-water-ebook",
        "description": "180-page guide on harnessing the Water element for harmony, prosperity, and creativity.",
        "type": ProductType.digital,
        "price": 14.00,
        "stock": 9999,
        "digital_filename": "feng-shui-water.pdf",
        "images": ["https://images.unsplash.com/photo-1519681393784-d120267933ba?w=800"],
    },
    {
        "name": "Navy UI Kit (Figma)",
        "slug": "navy-ui-kit-figma",
        "description": "Premium Figma UI kit with 200+ components in the Navy/Silver feng shui palette.",
        "type": ProductType.digital,
        "price": 49.00,
        "stock": 9999,
        "digital_filename": "navy-ui-kit.fig",
        "images": ["https://images.unsplash.com/photo-1559028012-481c04fa702d?w=800"],
    },
    {
        "name": "Wallpaper Collection - Ocean Vol.1",
        "slug": "wallpaper-ocean-vol-1",
        "description": "30 high-resolution (4K) ocean and water-themed wallpapers for desktop & mobile.",
        "type": ProductType.digital,
        "price": 9.00,
        "stock": 9999,
        "digital_filename": "wallpaper-ocean-v1.zip",
        "images": ["https://images.unsplash.com/photo-1505142468610-359e7d316be0?w=800"],
    },
]


def seed() -> None:
    wait_for_db()
    Base.metadata.create_all(bind=engine)
    migrate_schema()

    db = SessionLocal()
    try:
        admin = db.query(User).filter(User.email == settings.ADMIN_EMAIL).first()
        if not admin:
            admin = User(
                email=settings.ADMIN_EMAIL,
                full_name="Store Admin",
                hashed_password=hash_password(settings.ADMIN_PASSWORD),
                is_admin=True,
            )
            db.add(admin)
            db.flush()
            db.add(Cart(user_id=admin.id))
            print(f"[seed] Created admin user: {settings.ADMIN_EMAIL}")

        if db.query(Category).count() == 0:
            for c in SAMPLE_CATEGORIES:
                db.add(Category(**c))
            print(f"[seed] Inserted {len(SAMPLE_CATEGORIES)} categories")

        if db.query(Tag).count() == 0:
            for slug in SAMPLE_TAGS:
                db.add(Tag(name=slug.replace("-", " ").title(), slug=slug))
            print(f"[seed] Inserted {len(SAMPLE_TAGS)} tags")

        if db.query(Product).count() == 0:
            for p in SAMPLE_PRODUCTS:
                db.add(Product(**p))
            print(f"[seed] Inserted {len(SAMPLE_PRODUCTS)} products")

        db.commit()

        cats = {c.slug: c for c in db.query(Category).all()}
        tag_map = {t.slug: t for t in db.query(Tag).all()}
        for slug, links in PRODUCT_LINKS.items():
            product = db.query(Product).filter(Product.slug == slug).first()
            if not product:
                continue
            if not product.categories:
                product.categories = [cats[s] for s in links["categories"] if s in cats]
            if not product.tags:
                product.tags = [tag_map[s] for s in links["tags"] if s in tag_map]

        already_featured = db.query(Product).filter(Product.is_featured.is_(True)).count()
        if already_featured == 0:
            for slug in FEATURED_SLUGS:
                p = db.query(Product).filter(Product.slug == slug).first()
                if p:
                    p.is_featured = True
            print(f"[seed] Marked {len(FEATURED_SLUGS)} products as featured")

        if not db.get(SiteSetting, "footer"):
            db.add(SiteSetting(key="footer", value=DEFAULT_FOOTER))
            print("[seed] Inserted default footer config")

        if not db.get(SiteSetting, "home"):
            db.add(SiteSetting(key="home", value=DEFAULT_HOME))
            print("[seed] Inserted default home config")

        if db.query(Page).count() == 0:
            about = Page(
                title="About",
                slug="about",
                content="<h2>About Ocean Store</h2><p>We curate physical and digital goods designed in harmony with the Water element.</p>",
                show_in_menu=True,
                position=1,
            )
            db.add(about)
            db.flush()
            db.add(
                Page(
                    title="Our Story",
                    slug="our-story",
                    content="<p>Founded by tide-watchers and design lovers...</p>",
                    parent_id=about.id,
                    position=1,
                )
            )
            db.add(
                Page(
                    title="Team",
                    slug="team",
                    content="<p>A small crew obsessed with Navy + Silver.</p>",
                    parent_id=about.id,
                    position=2,
                )
            )
            help_page = Page(
                title="Help",
                slug="help",
                content="<p>Need a hand?</p>",
                show_in_menu=True,
                position=2,
            )
            db.add(help_page)
            db.flush()
            db.add(
                Page(
                    title="FAQ",
                    slug="faq",
                    content="<h3>Frequently asked questions</h3><p><strong>How long is shipping?</strong> 3-7 business days.</p>",
                    parent_id=help_page.id,
                    position=1,
                )
            )
            db.add(
                Page(
                    title="Shipping policy",
                    slug="shipping",
                    content="<p>We ship worldwide via tracked carriers.</p>",
                    parent_id=help_page.id,
                    position=2,
                )
            )
            db.add(
                Page(
                    title="Contact",
                    slug="contact",
                    content="<p>Reach us at hello@oceanstore.com</p>",
                    show_in_menu=True,
                    position=3,
                )
            )
            db.add(
                Page(
                    title="Privacy policy",
                    slug="privacy",
                    content="<p>We respect your privacy. See full policy below...</p>",
                    show_in_menu=False,
                    position=99,
                )
            )
            print("[seed] Inserted sample pages tree")

        if db.query(FAQCategory).count() == 0:
            faq_data = [
                {
                    "name": "Orders & checkout",
                    "slug": "orders",
                    "description": "Common questions about placing and paying for orders.",
                    "position": 1,
                    "items": [
                        ("How do I place an order?",
                         "<p>Add items to your cart, click <strong>Checkout</strong>, and pick a payment method (PayPal, MOMO, Bank QR, or demo). Sign in or create an account if you haven't yet.</p>"),
                        ("Which payment methods do you accept?",
                         "<p>We accept <strong>PayPal</strong> (sandbox), <strong>MOMO</strong> e-wallet, and <strong>VietQR bank transfer</strong> from any Vietnamese bank app.</p>"),
                        ("Can I change or cancel an order after I place it?",
                         "<p>Email us within 1 hour of placing the order. After that, physical orders may already be shipping; digital orders are auto-fulfilled and final.</p>"),
                    ],
                },
                {
                    "name": "Shipping",
                    "slug": "shipping",
                    "description": "Delivery times, regions and tracking.",
                    "position": 2,
                    "items": [
                        ("How long does shipping take?",
                         "<p>Domestic Vietnam: 2-4 business days. International: 7-14 business days.</p>"),
                        ("Do you ship internationally?",
                         "<p>Yes - we ship to most countries via tracked carriers.</p>"),
                        ("How do I track my order?",
                         "<p>You'll receive a tracking number by email when your order ships. You can also see status in your <a href='/orders'>Orders page</a>.</p>"),
                    ],
                },
                {
                    "name": "Digital downloads",
                    "slug": "downloads",
                    "description": "Accessing files, license terms, re-download.",
                    "position": 3,
                    "items": [
                        ("Where do I get my digital files?",
                         "<p>Right after payment is confirmed, your <a href='/orders'>Orders page</a> shows a <strong>Download</strong> button per digital item. Links are tied to your account.</p>"),
                        ("Can I download a file again later?",
                         "<p>Yes - go to your Orders page anytime. Each download link is regenerated on demand and is valid for 15 minutes.</p>"),
                        ("What's the license on digital products?",
                         "<p>Digital goods are for personal use. UI kits and templates may be used in commercial projects under their own license file inside the bundle.</p>"),
                    ],
                },
                {
                    "name": "Returns & refunds",
                    "slug": "returns",
                    "description": "Our return window and refund process.",
                    "position": 4,
                    "items": [
                        ("Can I return a physical product?",
                         "<p>Yes, within 30 days of delivery, in original condition. Email us first to start the process.</p>"),
                        ("Are digital products refundable?",
                         "<p>Digital purchases are final once the file is downloaded, except for technical issues - we'll always make those right.</p>"),
                    ],
                },
            ]
            for cat_data in faq_data:
                items = cat_data.pop("items")
                cat = FAQCategory(**cat_data)
                db.add(cat)
                db.flush()
                for pos, (q, a) in enumerate(items, 1):
                    db.add(
                        FAQItem(
                            category_id=cat.id,
                            question=q,
                            answer=a,
                            position=pos,
                        )
                    )
            print(f"[seed] Inserted {len(faq_data)} FAQ categories with items")

        db.commit()
        _backfill_vi_translations(db)

        os.makedirs(settings.DIGITAL_FILES_DIR, exist_ok=True)
        for p in SAMPLE_PRODUCTS:
            if p.get("digital_filename"):
                target = os.path.join(settings.DIGITAL_FILES_DIR, p["digital_filename"])
                if not os.path.exists(target):
                    with open(target, "wb") as f:
                        f.write(
                            b"This is a placeholder for the digital product. "
                            b"Replace with the real asset in production.\n"
                        )
            print(f"[seed] Ensured digital placeholder exists for {p.get('digital_filename')}")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
