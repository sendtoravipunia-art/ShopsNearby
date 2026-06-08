package com.shopsNearby.repository;

import com.shopsNearby.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByShopId(Long shopId);
    List<Product> findByIsAvailableTrue();

    @Query("SELECT p FROM Product p WHERE LOWER(p.name) LIKE LOWER(CONCAT('%',:query,'%')) AND p.isAvailable = true")
    List<Product> searchByName(@Param("query") String query);

    @Query("SELECT p FROM Product p WHERE LOWER(p.name) LIKE LOWER(CONCAT('%',:query,'%')) AND LOWER(p.shopName) IN (SELECT LOWER(s.name) FROM Shop s WHERE LOWER(s.village) = LOWER(:village)) AND p.isAvailable = true")
    List<Product> searchByNameAndVillage(@Param("query") String query, @Param("village") String village);

    List<Product> findByShopIdAndIsAvailableTrue(Long shopId);
}
