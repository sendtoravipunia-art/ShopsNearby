# 🛒 ShopsNearby — Village Commerce Platform

A full-stack web application that connects **local shopkeepers** with **nearby customers** in villages and small towns. Built with Spring Boot + MySQL + JWT Authentication.

---

## 📌 Features

### 👤 Customer
- Register & Login (JWT based)
- Browse shops and products nearby
- Place orders from local shops
- View order history

### 🏪 Shopkeeper
- Register & set up shop
- Add / manage products with categories
- View and manage incoming orders
- Dashboard with shop overview

### 🔐 Security
- JWT (JSON Web Token) based authentication
- Role-based access control (CUSTOMER / SHOPKEEPER)
- Spring Security integration

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Java 11, Spring Boot 2.7.14 |
| Security | Spring Security + JWT (jjwt 0.11.5) |
| Database | MySQL 8 |
| ORM | Spring Data JPA / Hibernate |
| Frontend | HTML, CSS, JavaScript (Vanilla) |
| Build Tool | Maven |

---

## 📁 Project Structure

```
ShopsNearby/
├── src/main/java/com/shopsNearby/
│   ├── config/          # Security & Web configuration
│   ├── controller/      # REST Controllers (Auth, Customer, Shopkeeper, Public)
│   ├── dto/             # Data Transfer Objects
│   ├── entity/          # JPA Entities (User, Shop, Product, Order, etc.)
│   ├── exception/       # Global Exception Handling
│   ├── repository/      # Spring Data JPA Repositories
│   ├── security/        # JWT Filter, Token Provider, UserDetailsService
│   └── ShopsNearbyApplication.java
├── src/main/resources/
│   ├── static/          # Frontend (HTML, CSS, JS)
│   │   ├── index.html
│   │   ├── register.html
│   │   ├── customer/
│   │   └── shopkeeper/
│   ├── application.properties
│   └── data.sql
└── pom.xml
```

---

## ⚙️ Setup & Run

### Prerequisites
- Java 11+
- MySQL 8+
- Maven 3.6+

### 1. Clone the Repository
```bash
git clone https://github.com/sendtoravipunia-art/ShopsNearby.git
cd ShopsNearby
```

### 2. Create MySQL Database
```sql
CREATE DATABASE shops_nearby;
```

### 3. Configure application.properties
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/shops_nearby
spring.datasource.username=YOUR_MYSQL_USERNAME
spring.datasource.password=YOUR_MYSQL_PASSWORD
```

### 4. Run the Application
```bash
mvn spring-boot:run
```

### 5. Open in Browser
```
http://localhost:8080
```

---

## 🔗 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login & get JWT token |

### Customer
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/customer/shops` | Get all shops |
| GET | `/api/customer/products` | Get products |
| POST | `/api/customer/orders` | Place an order |
| GET | `/api/customer/orders` | View my orders |

### Shopkeeper
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/shopkeeper/shop` | Setup shop |
| POST | `/api/shopkeeper/products` | Add product |
| GET | `/api/shopkeeper/orders` | View orders |
| PUT | `/api/shopkeeper/orders/{id}` | Update order status |

---

## 👨‍💻 Author

**Vikas Punia**
- GitHub: [@sendtoravipunia-art](https://github.com/sendtoravipunia-art)

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).
