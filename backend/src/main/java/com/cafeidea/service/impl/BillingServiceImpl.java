package com.cafeidea.service.impl;

import com.cafeidea.dto.response.BillVerificationResponse;
import com.cafeidea.dto.response.OrderResponse;
import com.cafeidea.entity.Order;
import com.cafeidea.entity.OrderItem;
import com.cafeidea.enums.PaymentStatus;
import com.cafeidea.exception.ResourceNotFoundException;
import com.cafeidea.repository.OrderRepository;
import com.cafeidea.service.AccessControlService;
import com.cafeidea.service.BillingService;
import com.itextpdf.barcodes.BarcodeQRCode;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.xobject.PdfFormXObject;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.*;
import com.itextpdf.layout.properties.HorizontalAlignment;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BillingServiceImpl implements BillingService {

    private final OrderRepository orderRepository;
    private final AccessControlService accessControl;

    @Value("${app.jwt.secret}")
    private String hmacSecret;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Override
    public byte[] generateOrderBillPdf(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (PdfWriter writer = new PdfWriter(out);
             PdfDocument pdf = new PdfDocument(writer);
             Document doc = new Document(pdf)) {

            DateTimeFormatter dtf = DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm");

            // Header
            doc.add(new Paragraph(order.getRestaurant().getName())
                    .setBold().setFontSize(20).setTextAlignment(TextAlignment.CENTER));
            doc.add(new Paragraph("Tax Invoice / Bill")
                    .setFontSize(12).setTextAlignment(TextAlignment.CENTER));
            doc.add(new LineSeparator(new com.itextpdf.kernel.pdf.canvas.draw.SolidLine()));

            // Order meta
            doc.add(new Paragraph("Order #" + order.getId()
                    + "    Date: " + (order.getCreatedAt() != null ? order.getCreatedAt().format(dtf) : "-"))
                    .setFontSize(10));
            if (order.getTable() != null) {
                doc.add(new Paragraph("Table: " + order.getTable().getTableNumber()).setFontSize(10));
            }
            doc.add(new Paragraph("Order Type: " + order.getOrderType()
                    + "    Payment Status: " + order.getPaymentStatus()).setFontSize(10));
            if (order.getUpiTransactionId() != null) {
                doc.add(new Paragraph("UPI Ref: " + order.getUpiTransactionId()).setFontSize(10));
            }
            doc.add(new Paragraph(" "));

            // Items table
            Table table = new Table(UnitValue.createPercentArray(new float[]{50, 15, 15, 20}))
                    .useAllAvailableWidth();
            table.addHeaderCell(headerCell("Item"));
            table.addHeaderCell(headerCell("Qty"));
            table.addHeaderCell(headerCell("Rate (₹)"));
            table.addHeaderCell(headerCell("Amount (₹)"));

            List<OrderItem> items = order.getItems();
            if (items != null) {
                for (OrderItem item : items) {
                    table.addCell(item.getMenuItem().getName());
                    table.addCell(String.valueOf(item.getQuantity()));
                    table.addCell(item.getUnitPrice().toPlainString());
                    table.addCell(item.getSubtotal().toPlainString());
                }
            }
            doc.add(table);
            doc.add(new Paragraph(" "));

            // Totals
            doc.add(new Paragraph("Sub-Total: ₹" + order.getTotalAmount().toPlainString())
                    .setTextAlignment(TextAlignment.RIGHT));
            if (order.getPointsRedeemed() > 0) {
                doc.add(new Paragraph("Points Redeemed: " + order.getPointsRedeemed()
                        + "  (-₹" + order.getRedemptionDiscount().toPlainString() + ")")
                        .setTextAlignment(TextAlignment.RIGHT).setFontColor(ColorConstants.DARK_GRAY));
            }
            doc.add(new Paragraph("Amount Paid: ₹" + order.getAmountPaid().toPlainString())
                    .setBold().setFontSize(13).setTextAlignment(TextAlignment.RIGHT));
            if (order.getPointsEarned() > 0) {
                doc.add(new Paragraph("Points Earned: +" + order.getPointsEarned())
                        .setTextAlignment(TextAlignment.RIGHT).setFontColor(ColorConstants.DARK_GRAY));
            }

            doc.add(new LineSeparator(new com.itextpdf.kernel.pdf.canvas.draw.SolidLine()));

            // Embed verification QR code when payment is completed
            if (order.getPaymentStatus() == PaymentStatus.PAID) {
                String qrPayload = buildQrPayload(order);
                BarcodeQRCode qrCode = new BarcodeQRCode(qrPayload);
                PdfFormXObject qrObject = qrCode.createFormXObject(ColorConstants.BLACK, pdf);
                Image qrImage = new Image(qrObject)
                        .setWidth(130)
                        .setHeight(130)
                        .setHorizontalAlignment(HorizontalAlignment.CENTER);

                doc.add(new Paragraph(" "));
                doc.add(new Paragraph("Scan to Verify Payment & Order Details")
                        .setBold().setFontSize(10).setTextAlignment(TextAlignment.CENTER));
                doc.add(qrImage);
                doc.add(new Paragraph("Order #" + order.getId() + " · Paid ₹" + order.getAmountPaid().toPlainString())
                        .setFontSize(8).setTextAlignment(TextAlignment.CENTER).setFontColor(ColorConstants.DARK_GRAY));
            } else {
                doc.add(new Paragraph("Payment Pending — Verification QR code is generated after payment.")
                        .setFontSize(9).setTextAlignment(TextAlignment.CENTER).setFontColor(ColorConstants.DARK_GRAY));
            }

            doc.add(new Paragraph("Thank you for visiting " + order.getRestaurant().getName() + "!")
                    .setTextAlignment(TextAlignment.CENTER).setItalic());

        } catch (Exception e) {
            throw new RuntimeException("Failed to generate PDF bill", e);
        }

        return out.toByteArray();
    }

    @Override
    public BillVerificationResponse verifyOrderBill(String callerIdentifier, Long orderId, String signature) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        accessControl.requireCafeOwnerOrAdmin(callerIdentifier, order.getRestaurant());

        String expectedSig = computeSignature(order);
        boolean sigValid = signature != null && MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                signature.trim().getBytes(StandardCharsets.UTF_8)
        );
        boolean isPaid = order.getPaymentStatus() == PaymentStatus.PAID;

        List<OrderResponse.OrderItemResponse> itemResponses = order.getItems() == null
                ? List.of()
                : order.getItems().stream()
                        .map(i -> new OrderResponse.OrderItemResponse(
                                i.getMenuItem().getId(),
                                i.getMenuItem().getName(),
                                i.getQuantity(),
                                i.getUnitPrice(),
                                i.getSubtotal(),
                                i.isPaidWithPoints()))
                        .toList();

        String customerName = order.getCustomer().getName() != null && !order.getCustomer().getName().isBlank()
                ? order.getCustomer().getName()
                : order.getCustomer().getEmail();

        return new BillVerificationResponse(
                sigValid && isPaid,
                sigValid,
                order.getId(),
                order.getRestaurant().getId(),
                order.getRestaurant().getName(),
                customerName,
                order.getOrderType().name(),
                order.getStatus().name(),
                order.getPaymentStatus().name(),
                order.getAmountPaid(),
                order.getUpiTransactionId(),
                order.getCreatedAt(),
                itemResponses
        );
    }

    private String buildQrPayload(Order order) {
        String sig = computeSignature(order);
        String itemSummary = order.getItems() == null ? "" : order.getItems().stream()
                .map(i -> i.getMenuItem().getName() + " x" + i.getQuantity())
                .collect(Collectors.joining(", "));
        String upi = order.getUpiTransactionId() != null ? order.getUpiTransactionId() : "N/A";
        return frontendUrl + "/verify-bill"
                + "?orderId=" + order.getId()
                + "&cafe=" + urlEncode(order.getRestaurant().getName())
                + "&amt=" + urlEncode(order.getAmountPaid().toPlainString())
                + "&status=" + order.getPaymentStatus().name()
                + "&upi=" + urlEncode(upi)
                + "&items=" + urlEncode(itemSummary)
                + "&sig=" + sig;
    }

    private String computeSignature(Order order) {
        String data = order.getId() + "|"
                + order.getRestaurant().getId() + "|"
                + order.getAmountPaid().toPlainString() + "|"
                + order.getPaymentStatus().name() + "|"
                + (order.getUpiTransactionId() != null ? order.getUpiTransactionId() : "");
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(hmacSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(raw).substring(0, 16);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to sign bill QR", e);
        }
    }

    private String urlEncode(String val) {
        return URLEncoder.encode(val, StandardCharsets.UTF_8);
    }

    private Cell headerCell(String text) {
        return new Cell().add(new Paragraph(text).setBold())
                .setBackgroundColor(ColorConstants.LIGHT_GRAY);
    }
}
