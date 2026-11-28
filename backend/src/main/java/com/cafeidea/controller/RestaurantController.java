package com.cafeidea.controller;

import com.cafeidea.dto.request.CreateRestaurantRequest;
import com.cafeidea.dto.request.UpdateLoyaltyConfigRequest;
import com.cafeidea.dto.response.RestaurantResponse;
import com.cafeidea.entity.Restaurant;
import com.cafeidea.entity.User;
import com.cafeidea.enums.UserRole;
import com.cafeidea.exception.ResourceNotFoundException;
import com.cafeidea.exception.UnauthorizedException;
import com.cafeidea.repository.RestaurantRepository;
import com.cafeidea.repository.RestaurantTableRepository;
import com.cafeidea.repository.UserRepository;
import com.cafeidea.service.AccessControlService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/restaurants")
@RequiredArgsConstructor
public class RestaurantController {

        private final RestaurantRepository restaurantRepository;
        private final RestaurantTableRepository tableRepository;
        private final UserRepository userRepository;
        private final AccessControlService accessControl;

        /** Public – list all active cafes */
        @GetMapping
        public ResponseEntity<List<RestaurantResponse>> listAll() {
                List<RestaurantResponse> list = restaurantRepository.findAll().stream()
                                .filter(Restaurant::isActive)
                                .map(this::toResponse)
                                .toList();
                return ResponseEntity.ok(list);
        }

        /** Cafe Owner sees only his own cafes; Admin sees all cafes */
        @GetMapping("/my")
        public ResponseEntity<List<RestaurantResponse>> listMyCafes(Principal principal) {
                User caller = accessControl.requireUser(principal.getName());
                if (caller.getRole() == UserRole.ADMIN) {
                        return ResponseEntity
                                        .ok(restaurantRepository.findAll().stream().map(this::toResponse).toList());
                }
                if (caller.getRole() == UserRole.RESTAURANT_OWNER) {
                        return ResponseEntity.ok(restaurantRepository.findByOwner(caller).stream()
                                        .map(this::toResponse)
                                        .toList());
                }
                throw new UnauthorizedException("Only Cafe Owners or Admins can access this endpoint.");
        }

        @GetMapping("/{id}")
        public ResponseEntity<RestaurantResponse> getById(@PathVariable Long id) {
                Restaurant r = restaurantRepository.findById(id)
                                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found: " + id));
                return ResponseEntity.ok(toResponse(r));
        }

        @GetMapping("/qr/{qrCode}")
        public ResponseEntity<RestaurantResponse> getByQr(@PathVariable String qrCode) {
                Restaurant r = restaurantRepository.findByQrCode(qrCode)
                                .orElseThrow(() -> new ResourceNotFoundException(
                                                "Restaurant not found for QR: " + qrCode));
                return ResponseEntity.ok(toResponse(r));
        }

        /** Admin only – create a new cafe and assign an owner */
        @PostMapping
        public ResponseEntity<RestaurantResponse> createRestaurant(
                        Principal principal,
                        @Valid @RequestBody CreateRestaurantRequest req) {
                accessControl.requireAdmin(principal.getName());

                User owner = userRepository.findByPhone(req.ownerPhone())
                                .orElseGet(() -> userRepository.save(User.builder()
                                                .phone(req.ownerPhone())
                                                .name(req.ownerName() != null ? req.ownerName() : "Cafe Owner")
                                                .role(UserRole.RESTAURANT_OWNER)
                                                .verified(true)
                                                .build()));

                Restaurant restaurant = restaurantRepository.save(Restaurant.builder()
                                .name(req.name())
                                .description(req.description())
                                .address(req.address())
                                .phone(req.phone())
                                .email(req.email())
                                .qrCode("QR-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                                .subscriptionPlan(req.subscriptionPlan())
                                .active(true)
                                .pointsPerHundredRupees(req.pointsPerHundredRupees())
                                .redemptionThreshold(req.redemptionThreshold())
                                .pointValueInRupees(req.pointValueInRupees())
                                .owner(owner)
                                .build());

                return ResponseEntity.ok(toResponse(restaurant));
        }

        /** Cafe Owner (own cafe only) or Admin – configure reward points rules */
        @PatchMapping("/{id}/loyalty-config")
        public ResponseEntity<RestaurantResponse> updateLoyaltyConfig(
                        Principal principal,
                        @PathVariable Long id,
                        @Valid @RequestBody UpdateLoyaltyConfigRequest req) {
                Restaurant r = restaurantRepository.findById(id)
                                .orElseThrow(() -> new ResourceNotFoundException("Restaurant not found: " + id));
                accessControl.requireCafeOwnerOrAdmin(principal.getName(), r);

                r.setPointsPerHundredRupees(req.pointsPerHundredRupees());
                r.setRedemptionThreshold(req.redemptionThreshold());
                r.setPointValueInRupees(req.pointValueInRupees());
                return ResponseEntity.ok(toResponse(restaurantRepository.save(r)));
        }

        private RestaurantResponse toResponse(Restaurant r) {
                List<RestaurantResponse.TableResponse> tables = tableRepository
                                .findByRestaurantAndActiveTrue(r)
                                .stream()
                                .map(t -> new RestaurantResponse.TableResponse(
                                                t.getId(), t.getTableNumber(), t.getQrCode(), t.getCapacity()))
                                .toList();
                return new RestaurantResponse(
                                r.getId(), r.getName(), r.getDescription(), r.getAddress(), r.getPhone(),
                                r.getQrCode(), r.getSubscriptionPlan(), r.getPointsPerHundredRupees(),
                                r.getRedemptionThreshold(), r.getPointValueInRupees(), tables);
        }
}
