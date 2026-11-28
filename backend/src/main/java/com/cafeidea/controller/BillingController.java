package com.cafeidea.controller;

import com.cafeidea.dto.response.BillVerificationResponse;
import com.cafeidea.service.BillingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/billing")
@RequiredArgsConstructor
public class BillingController {

    private final BillingService billingService;

    @GetMapping("/order/{orderId}/pdf")
    public ResponseEntity<byte[]> downloadBill(@PathVariable Long orderId) {
        byte[] pdfBytes = billingService.generateOrderBillPdf(orderId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=bill-" + orderId + ".pdf")
                .body(pdfBytes);
    }

    /** Cafe Owner (own cafe only) or Admin – verify a customer's bill QR code */
    @GetMapping("/verify")
    public ResponseEntity<BillVerificationResponse> verifyBill(
            Principal principal,
            @RequestParam Long orderId,
            @RequestParam String sig) {
        return ResponseEntity.ok(billingService.verifyOrderBill(principal.getName(), orderId, sig));
    }
}
