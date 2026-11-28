package com.cafeidea.service;

import com.cafeidea.dto.response.BillVerificationResponse;

public interface BillingService {
    byte[] generateOrderBillPdf(Long orderId);
    BillVerificationResponse verifyOrderBill(String callerIdentifier, Long orderId, String signature);
}
