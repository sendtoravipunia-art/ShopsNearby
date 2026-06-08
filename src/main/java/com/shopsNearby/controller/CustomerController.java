package com.shopsNearby.controller;

import com.shopsNearby.dto.ApiResponse;
import com.shopsNearby.dto.OrderDto;
import com.shopsNearby.dto.OrderItemDto;
import com.shopsNearby.entity.*;
import com.shopsNearby.exception.ResourceNotFoundException;
import com.shopsNearby.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/customer")
public class CustomerController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ShopRepository shopRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String email = auth.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDashboard() {
        User user = getCurrentUser();
        List<Order> orders = orderRepository.findByCustomerIdOrderByCreatedAtDesc(user.getId());
        List<Shop> nearbyShops = user.getVillage() != null && !user.getVillage().isEmpty()
                ? shopRepository.findByVillageIgnoreCase(user.getVillage())
                : shopRepository.findByIsActiveTrue();

        Map<String, Object> dashboard = new HashMap<>();
        dashboard.put("name", user.getName());
        dashboard.put("village", user.getVillage());
        dashboard.put("recentOrdersCount", orders.size());
        dashboard.put("nearbyShopsCount", nearbyShops.size());

        return ResponseEntity.ok(ApiResponse.success("Dashboard loaded", dashboard));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<Product>>> searchProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String village) {
        List<Product> products;
        if (q != null && !q.trim().isEmpty()) {
            if (village != null && !village.trim().isEmpty()) {
                products = productRepository.searchByNameAndVillage(q.trim(), village.trim());
            } else {
                products = productRepository.searchByName(q.trim());
            }
        } else {
            products = productRepository.findByIsAvailableTrue();
        }
        return ResponseEntity.ok(ApiResponse.success("Search results", products));
    }

    @GetMapping("/shops/{village}")
    public ResponseEntity<ApiResponse<List<Shop>>> getShopsByVillage(@PathVariable String village) {
        List<Shop> shops = shopRepository.findByVillageIgnoreCase(village);
        return ResponseEntity.ok(ApiResponse.success("Shops found", shops));
    }

    @GetMapping("/shops/detail/{shopId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getShopDetail(@PathVariable Long shopId) {
        Shop shop = shopRepository.findById(shopId)
                .orElseThrow(() -> new ResourceNotFoundException("Shop", "id", shopId));
        List<Product> products = productRepository.findByShopIdAndIsAvailableTrue(shopId);

        Map<String, Object> detail = new HashMap<>();
        detail.put("shop", shop);
        detail.put("products", products);

        return ResponseEntity.ok(ApiResponse.success("Shop detail retrieved", detail));
    }

    @PostMapping("/orders")
    public ResponseEntity<ApiResponse<Order>> placeOrder(@RequestBody OrderDto orderDto) {
        User user = getCurrentUser();

        Shop shop = shopRepository.findById(orderDto.getShopId())
                .orElseThrow(() -> new ResourceNotFoundException("Shop", "id", orderDto.getShopId()));

        if (orderDto.getItems() == null || orderDto.getItems().isEmpty()) {
            throw new RuntimeException("Order must have at least one item");
        }

        Order order = new Order();
        order.setCustomerId(user.getId());
        order.setCustomerName(user.getName());
        order.setShopId(shop.getId());
        order.setShopName(shop.getName());
        order.setStatus("PENDING");
        order.setDeliveryAddress(orderDto.getDeliveryAddress());
        order.setNotes(orderDto.getNotes());

        double totalAmount = 0.0;
        List<OrderItem> orderItems = new ArrayList<>();

        for (OrderItemDto itemDto : orderDto.getItems()) {
            Product product = productRepository.findById(itemDto.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product", "id", itemDto.getProductId()));

            OrderItem item = new OrderItem();
            item.setProductId(product.getId());
            item.setProductName(product.getName());
            item.setQuantity(itemDto.getQuantity());
            item.setPrice(product.getPrice());
            orderItems.add(item);

            totalAmount += product.getPrice() * itemDto.getQuantity();
        }

        order.setTotalAmount(totalAmount);
        Order savedOrder = orderRepository.save(order);

        for (OrderItem item : orderItems) {
            item.setOrderId(savedOrder.getId());
            orderItemRepository.save(item);
        }

        return ResponseEntity.ok(ApiResponse.success("Order placed successfully", savedOrder));
    }

    @GetMapping("/orders")
    public ResponseEntity<ApiResponse<List<Order>>> getMyOrders() {
        User user = getCurrentUser();
        List<Order> orders = orderRepository.findByCustomerIdOrderByCreatedAtDesc(user.getId());
        return ResponseEntity.ok(ApiResponse.success("Orders retrieved", orders));
    }

    @GetMapping("/orders/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getOrderDetail(@PathVariable Long id) {
        User user = getCurrentUser();
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", id));

        if (!order.getCustomerId().equals(user.getId())) {
            throw new RuntimeException("Access denied");
        }

        List<OrderItem> items = orderItemRepository.findByOrderId(id);

        Map<String, Object> detail = new HashMap<>();
        detail.put("order", order);
        detail.put("items", items);

        return ResponseEntity.ok(ApiResponse.success("Order detail retrieved", detail));
    }

    @DeleteMapping("/orders/{id}")
    public ResponseEntity<ApiResponse<?>> cancelOrder(@PathVariable Long id) {
        User user = getCurrentUser();
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order", "id", id));

        if (!order.getCustomerId().equals(user.getId())) {
            throw new RuntimeException("Access denied");
        }

        if (!"PENDING".equals(order.getStatus())) {
            throw new RuntimeException("Only PENDING orders can be cancelled");
        }

        order.setStatus("CANCELLED");
        orderRepository.save(order);

        return ResponseEntity.ok(ApiResponse.success("Order cancelled successfully"));
    }
}
