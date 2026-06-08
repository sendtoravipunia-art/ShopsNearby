package com.shopsNearby.controller;

import com.shopsNearby.dto.ApiResponse;
import com.shopsNearby.dto.ProductDto;
import com.shopsNearby.entity.*;
import com.shopsNearby.exception.ResourceNotFoundException;
import com.shopsNearby.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/shopkeeper")
public class ShopkeeperController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ShopRepository shopRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (!"SHOPKEEPER".equals(user.getRole())) {
            throw new RuntimeException("Access denied: SHOPKEEPER role required");
        }
        return user;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDashboard() {
        User user = getCurrentUser();
        Optional<Shop> shopOpt = shopRepository.findByOwnerUserId(user.getId());

        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("name", user.getName());

        if (shopOpt.isPresent()) {
            Shop shop = shopOpt.get();
            List<Product> products = productRepository.findByShopId(shop.getId());
            List<Order> orders = orderRepository.findByShopIdOrderByCreatedAtDesc(shop.getId());
            long pendingOrders = orders.stream().filter(o -> "PENDING".equals(o.getStatus())).count();

            dashboard.put("shopName", shop.getName());
            dashboard.put("shopId", shop.getId());
            dashboard.put("hasShop", true);
            dashboard.put("totalProducts", products.size());
            dashboard.put("totalOrders", orders.size());
            dashboard.put("pendingOrders", pendingOrders);
        } else {
            dashboard.put("hasShop", false);
            dashboard.put("totalProducts", 0);
            dashboard.put("totalOrders", 0);
            dashboard.put("pendingOrders", 0);
        }

        return ResponseEntity.ok(ApiResponse.success("Dashboard loaded", dashboard));
    }

    @PostMapping("/shop")
    public ResponseEntity<ApiResponse<Shop>> createShop(@RequestBody Shop shopRequest) {
        User user = getCurrentUser();

        if (shopRepository.findByOwnerUserId(user.getId()).isPresent()) {
            throw new RuntimeException("You already have a shop");
        }

        Shop shop = new Shop();
        shop.setName(shopRequest.getName());
        shop.setDescription(shopRequest.getDescription());
        shop.setOwnerUserId(user.getId());
        shop.setOwnerName(user.getName());
        shop.setAddress(shopRequest.getAddress());
        shop.setVillage(shopRequest.getVillage());
        shop.setPhone(shopRequest.getPhone());
        shop.setWhatsapp(shopRequest.getWhatsapp());
        shop.setDeliveryAvailable(shopRequest.isDeliveryAvailable());
        shop.setActive(true);

        Shop savedShop = shopRepository.save(shop);
        return ResponseEntity.ok(ApiResponse.success("Shop created successfully", savedShop));
    }

    @GetMapping("/shop")
    public ResponseEntity<ApiResponse<Shop>> getMyShop() {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found. Please create your shop first."));
        return ResponseEntity.ok(ApiResponse.success("Shop retrieved", shop));
    }

    @PutMapping("/shop")
    public ResponseEntity<ApiResponse<Shop>> updateShop(@RequestBody Shop shopRequest) {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        shop.setName(shopRequest.getName());
        shop.setDescription(shopRequest.getDescription());
        shop.setAddress(shopRequest.getAddress());
        shop.setVillage(shopRequest.getVillage());
        shop.setPhone(shopRequest.getPhone());
        shop.setWhatsapp(shopRequest.getWhatsapp());
        shop.setDeliveryAvailable(shopRequest.isDeliveryAvailable());

        Shop updatedShop = shopRepository.save(shop);
        return ResponseEntity.ok(ApiResponse.success("Shop updated successfully", updatedShop));
    }

    @PutMapping("/shop/delivery")
    public ResponseEntity<ApiResponse<Shop>> toggleDelivery() {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        shop.setDeliveryAvailable(!shop.isDeliveryAvailable());
        Shop updatedShop = shopRepository.save(shop);
        return ResponseEntity.ok(ApiResponse.success("Delivery status updated", updatedShop));
    }

    @GetMapping("/products")
    public ResponseEntity<ApiResponse<List<Product>>> getMyProducts() {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        List<Product> products = productRepository.findByShopId(shop.getId());
        return ResponseEntity.ok(ApiResponse.success("Products retrieved", products));
    }

    @PostMapping("/products")
    public ResponseEntity<ApiResponse<Product>> addProduct(@RequestBody ProductDto productDto) {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found. Please create your shop first."));

        String categoryName = productDto.getCategoryName();
        if (categoryName == null && productDto.getCategoryId() != null) {
            categoryName = categoryRepository.findById(productDto.getCategoryId())
                    .map(Category::getName).orElse("Unknown");
        }

        Product product = new Product();
        product.setShopId(shop.getId());
        product.setShopName(shop.getName());
        product.setName(productDto.getName());
        product.setDescription(productDto.getDescription());
        product.setCategoryId(productDto.getCategoryId());
        product.setCategoryName(categoryName);
        product.setPrice(productDto.getPrice());
        product.setStock(productDto.getStock());
        product.setUnit(productDto.getUnit());
        product.setAvailable(productDto.isAvailable());

        Product savedProduct = productRepository.save(product);
        return ResponseEntity.ok(ApiResponse.success("Product added successfully", savedProduct));
    }

    @PutMapping("/products/{id}")
    public ResponseEntity<ApiResponse<Product>> updateProduct(@PathVariable Long id, @RequestBody ProductDto productDto) {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        if (!product.getShopId().equals(shop.getId())) {
            throw new RuntimeException("Access denied");
        }

        String categoryName = productDto.getCategoryName();
        if (categoryName == null && productDto.getCategoryId() != null) {
            categoryName = categoryRepository.findById(productDto.getCategoryId())
                    .map(Category::getName).orElse("Unknown");
        }

        product.setName(productDto.getName());
        product.setDescription(productDto.getDescription());
        product.setCategoryId(productDto.getCategoryId());
        product.setCategoryName(categoryName);
        product.setPrice(productDto.getPrice());
        product.setStock(productDto.getStock());
        product.setUnit(productDto.getUnit());
        product.setAvailable(productDto.isAvailable());

        Product updatedProduct = productRepository.save(product);
        return ResponseEntity.ok(ApiResponse.success("Product updated successfully", updatedProduct));
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<ApiResponse<?>> deleteProduct(@PathVariable Long id) {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        if (!product.getShopId().equals(shop.getId())) {
            throw new RuntimeException("Access denied");
        }

        productRepository.delete(product);
        return ResponseEntity.ok(ApiResponse.success("Product deleted successfully"));
    }

    @PutMapping("/products/{id}/toggle")
    public ResponseEntity<ApiResponse<Product>> toggleProductAvailability(@PathVariable Long id) {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", "id", id));

        if (!product.getShopId().equals(shop.getId())) {
            throw new RuntimeException("Access denied");
        }

        product.setAvailable(!product.isAvailable());
        Product updatedProduct = productRepository.save(product);
        return ResponseEntity.ok(ApiResponse.success("Product availability toggled", updatedProduct));
    }

    @GetMapping("/orders")
    public ResponseEntity<ApiResponse<List<Order>>> getMyOrders() {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        List<Order> orders = orderRepository.findByShopIdOrderByCreatedAtDesc(shop.getId());
        return ResponseEntity.ok(ApiResponse.success("Orders retrieved", orders));
    }

    @PutMapping("/orders/{id}/status")
    public ResponseEntity<ApiResponse<Order>> updateOrderStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> statusRequest) {
        User user = getCurrentUser();
        Shop shop = shopRepository.findByOwnerUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop not found"));

        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", id));

        if (!order.getShopId().equals(shop.getId())) {
            throw new RuntimeException("Access denied");
        }

        String newStatus = statusRequest.get("status");
        if (newStatus == null || !List.of("CONFIRMED", "DELIVERED", "CANCELLED").contains(newStatus)) {
            throw new RuntimeException("Invalid status. Must be CONFIRMED, DELIVERED, or CANCELLED");
        }

        order.setStatus(newStatus);
        Order updatedOrder = orderRepository.save(order);
        return ResponseEntity.ok(ApiResponse.success("Order status updated", updatedOrder));
    }
}
