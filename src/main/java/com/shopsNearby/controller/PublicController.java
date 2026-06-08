package com.shopsNearby.controller;

import com.shopsNearby.dto.ApiResponse;
import com.shopsNearby.entity.Category;
import com.shopsNearby.entity.Product;
import com.shopsNearby.entity.Shop;
import com.shopsNearby.repository.CategoryRepository;
import com.shopsNearby.repository.ProductRepository;
import com.shopsNearby.repository.ShopRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private ShopRepository shopRepository;

    @Autowired
    private ProductRepository productRepository;

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<Category>>> getCategories() {
        List<Category> categories = categoryRepository.findAll();
        return ResponseEntity.ok(ApiResponse.success("Categories retrieved", categories));
    }

    @GetMapping("/shops")
    public ResponseEntity<ApiResponse<List<Shop>>> getActiveShops() {
        List<Shop> shops = shopRepository.findByIsActiveTrue();
        return ResponseEntity.ok(ApiResponse.success("Active shops retrieved", shops));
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
        return ResponseEntity.ok(ApiResponse.success("Products found", products));
    }
}
