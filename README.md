# Ocean Store

A modern POC e-commerce app for **physical and digital products** with PayPal checkout, designed in the **Navy + White + Silver** palette aligned to the **Water element (mạng Thủy)** in feng shui.

## Stack

| Layer       | Tech                                                       |
| ----------- | ---------------------------------------------------------- |
| Frontend    | React 18 + Vite + TypeScript + Tailwind CSS + React Query  |
| Backend     | FastAPI (Python 3.12) + SQLAlchemy 2 + Pydantic v2 + JWT   |
| Database    | PostgreSQL 16                                              |
| Payments    | PayPal REST API (sandbox) via `@paypal/react-paypal-js`    |
| Email (dev) | Mailhog                                                    |
| Runtime     | Docker Compose                                             |

## Features

- **Catalog** with physical & digital products, type filter, search
- **JWT auth** (register / login)
- **Cart** with persistent server-side state
- **PayPal** sandbox checkout (create + capture flow)
- **Digital delivery** - protected download endpoint after payment
- **Order history** with re-download links
- **Email confirmation** (rendered through Mailhog at `http://localhost:8025`)
- **Admin dashboard** - CRUD products, manage orders, view users, KPI stats

## Color palette (Water element)

| Token            | Hex     | Use                  |
| ---------------- | ------- | -------------------- |
| Navy 900 (primary) | `#0A2540` | Hero, headers, CTAs |
| Royal Blue 700   | `#1E3A8A` | Gradients, accents  |
| Ocean Deep       | `#0369A1` | Links, highlights   |
| Cyan Accent      | `#06B6D4` | Success, digital tag |
| Silver 400       | `#C0C0C0` | Borders, dividers   |
| White            | `#FFFFFF` | Surfaces            |
| Slate 50         | `#F8FAFC` | Page background     |

## Quick start

### 1. Get PayPal sandbox credentials

1. Go to <https://developer.paypal.com/dashboard/applications/sandbox>.
2. Create an app → copy **Client ID** and **Secret**.

### 2. Configure env

```powershell
Copy-Item .env.example .env
# then edit .env and paste PAYPAL_CLIENT_ID + PAYPAL_CLIENT_SECRET
```

### 3. Run

```powershell
docker compose up --build
```

Wait ~30 seconds for the first build. Then open:

| URL                      | What                                |
| ------------------------ | ----------------------------------- |
| <http://localhost:5173>  | Storefront                          |
| <http://localhost:8000/docs> | API (Swagger)                   |
| <http://localhost:8025>  | Mailhog inbox (catches all email)   |

### 4. Sign in

The seed script creates an admin user automatically:

- **Email:** `admin@oceanstore.com`
- **Password:** `Admin@12345`
- Admin panel: <http://localhost:5173/admin>

Or sign up at `/register` for a customer account.

### 5. Test a purchase

1. Add products to cart (physical and/or digital).
2. Go to checkout.
3. Pay with a PayPal sandbox **personal** test account from your developer dashboard (Sandbox → Accounts).
4. After approval, the order is captured server-side, stock is decremented, an email lands in Mailhog, and digital downloads become available on `/orders`.

## Project structure

```
.
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app
│   │   ├── core/                # config, security
│   │   ├── db/                  # session + seed
│   │   ├── models/              # SQLAlchemy models
│   │   ├── schemas/             # Pydantic schemas
│   │   ├── api/                 # routers (auth, products, cart, orders, downloads, admin)
│   │   └── services/            # paypal, email
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/                 # axios + endpoints
│   │   ├── components/          # Layout, Navbar, Footer, ProductCard, route guards
│   │   ├── pages/               # Home, Products, Detail, Cart, Checkout, Orders, Admin/*
│   │   ├── store/               # zustand: auth, cart
│   │   └── types/
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── .env.example
```

## API quick reference

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
GET    /api/v1/auth/me

GET    /api/v1/products
GET    /api/v1/products/{slug}

GET    /api/v1/cart
POST   /api/v1/cart/items
PUT    /api/v1/cart/items/{id}
DELETE /api/v1/cart/items/{id}

POST   /api/v1/orders/checkout    # create PayPal order
POST   /api/v1/orders/capture     # capture after approval
GET    /api/v1/orders
GET    /api/v1/orders/{id}
GET    /api/v1/downloads/{order_id}/{item_id}

# admin
GET    /api/v1/admin/stats
GET/POST/PUT/DELETE /api/v1/admin/products[/{id}]
GET    /api/v1/admin/orders
PUT    /api/v1/admin/orders/{id}/status
GET    /api/v1/admin/users
```

## Notes

- **Digital files** live in the `digital_files` Docker volume. The seed script creates placeholder text files - replace with real assets via the admin panel or by copying into the container/volume.
- **Schema is auto-created** on backend startup via `Base.metadata.create_all`. For production, add Alembic migrations.
- **Bcrypt + JWT** are used for auth; replace `SECRET_KEY` in `.env` with a long random string.

## Stop / clean up

```powershell
docker compose down              # stop
docker compose down -v           # stop and wipe DB & digital files
```
