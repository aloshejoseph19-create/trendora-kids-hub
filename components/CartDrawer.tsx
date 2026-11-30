"use client";

import React, { useState } from "react";
import {
  X,
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Tag,
  Check,
  Truck,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { formatPrice } from "@/lib/utils/format";
import { processServerCheckout, CheckoutResult } from "@/lib/services/serverCheckout";
import { offersService } from "@/lib/services/offersService";

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotal,
    totalCount,
    storeSettings,
  } = useCart();

  const [checkoutStep, setCheckoutStep] = useState<"cart" | "checkout" | "success">("cart");
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discountType: "percentage" | "fixed";
    discountValue: number;
    minPurchase: number;
  } | null>(null);
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Checkout form fields
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<CheckoutResult | null>(null);

  if (!isCartOpen) return null;

  const freeShippingThreshold = Number(storeSettings.freeShippingThreshold ?? 999);
  const standardShippingRate = Number(storeSettings.standardShippingRate ?? 99);
  const progressPercent =
    freeShippingThreshold <= 0
      ? 100
      : Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const amountNeeded = Math.max(0, freeShippingThreshold - subtotal);

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError(null);
    if (!promoCode.trim()) return;

    try {
      setIsApplyingPromo(true);
      const res = await offersService.validateStorefrontCoupon(promoCode, subtotal);
      if (res.valid && res.offer) {
        setAppliedPromo({
          code: res.offer.code,
          discountType: res.offer.discountType,
          discountValue: res.offer.discountValue,
          minPurchase: res.offer.minPurchase,
        });
        setPromoCode("");
      } else {
        setPromoError(res.error || "Invalid promo code.");
      }
    } catch (err: any) {
      setPromoError(err?.message || "Failed to validate promo code.");
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const promoEligible =
    Boolean(appliedPromo) && subtotal >= (appliedPromo?.minPurchase ?? 0);
  const discountAmount =
    appliedPromo && promoEligible
      ? appliedPromo.discountType === "percentage"
        ? Math.round(((subtotal * appliedPromo.discountValue) / 100) * 100) / 100
        : Math.min(subtotal, appliedPromo.discountValue)
      : 0;
  const shippingCost =
    subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : standardShippingRate;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingCost);

  const handleClose = () => {
    setIsCartOpen(false);
    if (checkoutStep === "success") {
      setCheckoutStep("cart");
      setCompletedOrder(null);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (!customerName.trim() || customerName.trim().length < 2) {
      setCheckoutError("Please enter your full name.");
      return;
    }
    if (!customerEmail.trim() || !customerEmail.includes("@")) {
      setCheckoutError("Please enter a valid email address.");
      return;
    }
    if (!customerPhone.trim() || customerPhone.replace(/[^0-9]/g, "").length < 10) {
      setCheckoutError("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (!streetAddress.trim() || !city.trim() || !postalCode.trim()) {
      setCheckoutError("Please enter complete street address, city, and PIN code.");
      return;
    }

    setIsSubmitting(true);
    try {
      const itemsPayload = cart.map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        size: item.selectedSize,
        color: item.selectedColor?.name,
      }));

      const res = await processServerCheckout(
        {
          name: customerName.trim(),
          email: customerEmail.trim(),
          phone: customerPhone.trim(),
          address: {
            street: streetAddress.trim(),
            city: city.trim(),
            state: stateName.trim() || "Kerala",
            postalCode: postalCode.trim(),
            country: "India",
          },
          notes: orderNotes.trim() || undefined,
        },
        itemsPayload,
        promoEligible ? appliedPromo?.code : undefined
      );

      if (res.success) {
        setCompletedOrder(res);
        setAppliedPromo(null);
        setPromoCode("");
        setPromoError(null);
        clearCart();
        setCheckoutStep("success");
      } else {
        setCheckoutError(res.error || "Order could not be placed. Please try again.");
      }
    } catch (err: any) {
      setCheckoutError(err.message || "An unexpected error occurred during checkout.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={handleClose}
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10">
        <aside aria-label="Shopping Bag" className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-300">
          {/* Drawer Header */}
          <div className="p-3.5 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-surface-subtle">
            <div className="flex items-center gap-2">
              {checkoutStep === "checkout" ? (
                <button
                  onClick={() => setCheckoutStep("cart")}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 transition-colors mr-1"
                  aria-label="Back to bag"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : null}
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-brand-coral/10 text-brand-coral flex items-center justify-center">
                {checkoutStep === "success" ? (
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
                ) : (
                  <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </div>
              <div>
                <h3 className="font-heading font-bold text-base sm:text-lg text-slate-900">
                  {checkoutStep === "cart" && "Your Play Bag"}
                  {checkoutStep === "checkout" && "Secure Checkout"}
                  {checkoutStep === "success" && "Order Confirmed!"}
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
                  {checkoutStep === "cart" && `${totalCount} ${totalCount === 1 ? "item" : "items"} selected`}
                  {checkoutStep === "checkout" && "Enter shipping details"}
                  {checkoutStep === "success" && `Order #${completedOrder?.orderNumber || ""}`}
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="p-1.5 sm:p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* STEP 1: CART VIEW */}
          {checkoutStep === "cart" && (
            <>
              {/* Free Shipping Progress Bar */}
              <div className="px-3.5 sm:px-5 py-2.5 sm:py-3.5 bg-brand-lavender/30 border-b border-purple-100">
                <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                  <span className="flex items-center gap-1.5 text-slate-700 text-[11px] sm:text-xs">
                    <Truck className="w-3.5 h-3.5 text-brand-mint shrink-0" />
                    {subtotal >= freeShippingThreshold ? (
                      <span className="text-brand-mint font-bold">
                        You unlocked FREE Express Shipping!
                      </span>
                    ) : (
                      <span>
                        Add <strong className="text-brand-coral font-bold">{formatPrice(amountNeeded)}</strong> for Free Shipping
                      </span>
                    )}
                  </span>
                  <span className="text-slate-500 font-bold text-xs">{progressPercent}%</span>
                </div>
                <div className="w-full h-1.5 sm:h-2 bg-purple-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-brand-yellow via-brand-coral to-brand-mint transition-all duration-300 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Cart Items List */}
              <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 divide-y divide-slate-100">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3 sm:space-y-4">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                      <ShoppingBag className="w-7 h-7 sm:w-8 sm:h-8" />
                    </div>
                    <h4 className="font-heading font-bold text-base sm:text-lg text-slate-800">
                      Your bag is empty
                    </h4>
                    <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                      Discover colorful organic dresses, handcrafted wooden toys, and baby essentials designed for joyful play.
                    </p>
                    <button
                      onClick={handleClose}
                      className="px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl sm:rounded-2xl bg-brand-coral text-white font-heading font-bold text-xs shadow-md hover:bg-brand-coral-hover transition-colors"
                    >
                      Start Exploring
                    </button>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="py-3 sm:py-4 flex gap-3 sm:gap-4 items-start group">
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl sm:rounded-2xl object-cover bg-surface-subtle flex-shrink-0 border border-slate-100"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1.5">
                          <h4 className="font-heading font-bold text-xs sm:text-sm text-slate-900 truncate">
                            {item.product.name}
                          </h4>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="text-slate-300 hover:text-red-500 p-0.5 sm:p-1 transition-colors shrink-0"
                            aria-label={`Remove ${item.product.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          </button>
                        </div>

                        {/* Color & Size Specs */}
                        <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-slate-500">
                          {item.selectedColor?.name && item.selectedColor.name !== "Default" && (
                            <>
                              <span className="flex items-center gap-1 font-medium truncate">
                                <span
                                  className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border border-slate-200 shrink-0"
                                  style={{ backgroundColor: item.selectedColor.hex }}
                                />
                                <span className="truncate max-w-[65px] sm:max-w-none">{item.selectedColor.name}</span>
                              </span>
                              <span>•</span>
                            </>
                          )}
                          <span className="font-semibold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded text-[10px] sm:text-xs">
                            {item.selectedSize}
                          </span>
                        </div>

                        {/* Quantity & Item Subtotal */}
                        <div className="flex items-center justify-between mt-2 sm:mt-3">
                          <div className="flex items-center border border-slate-200 rounded-lg bg-surface-subtle p-0.5">
                            <button
                              onClick={() => updateQuantity(item.id, -1)}
                              className="w-5 h-5 sm:w-6 sm:h-6 rounded flex items-center justify-center text-slate-600 hover:bg-white transition-colors"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            </button>
                            <span className="w-6 sm:w-7 text-center font-bold text-xs text-slate-800">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, 1)}
                              className="w-5 h-5 sm:w-6 sm:h-6 rounded flex items-center justify-center text-slate-600 hover:bg-white transition-colors"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            </button>
                          </div>

                          <span className="font-heading font-extrabold text-xs sm:text-sm text-slate-900">
                            {formatPrice(item.product.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Drawer Footer & Checkout */}
              {cart.length > 0 && (
                <div className="p-3.5 sm:p-5 border-t border-slate-100 bg-surface-subtle/80 space-y-3 sm:space-y-4">
                  {/* Promo Code Form */}
                  <form onSubmit={handleApplyPromo} className="space-y-1.5">
                    <div className="flex gap-1.5 sm:gap-2">
                      <div className="relative flex-1">
                        <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Enter promo code"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value)}
                          className="w-full bg-white border border-slate-200 text-xs rounded-xl py-2 pl-8 pr-2 sm:pr-3 uppercase font-mono tracking-wider focus:outline-hidden focus:ring-2 focus:ring-brand-yellow"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isApplyingPromo}
                        className="px-3.5 sm:px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold font-heading rounded-xl transition-colors shrink-0 disabled:opacity-50"
                      >
                        {isApplyingPromo ? "..." : "Apply"}
                      </button>
                    </div>
                    {appliedPromo && (
                      <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-semibold">
                        {promoEligible ? (
                          <span className="text-brand-mint flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Code {appliedPromo.code} applied (
                            {appliedPromo.discountType === "percentage"
                              ? `${appliedPromo.discountValue}% off`
                              : `${formatPrice(appliedPromo.discountValue)} off`}
                            )
                          </span>
                        ) : (
                          <span className="text-amber-600">
                            Code {appliedPromo.code} requires min {formatPrice(appliedPromo.minPurchase)}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setAppliedPromo(null)}
                          className="text-slate-400 hover:text-rose-600 underline ml-2"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                    {promoError && (
                      <p className="text-[10px] sm:text-[11px] text-red-500 font-medium">{promoError}</p>
                    )}
                  </form>

                  {/* Totals Breakdown */}
                  <div className="space-y-1 sm:space-y-1.5 text-xs text-slate-600 pt-0.5 sm:pt-1">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-bold text-slate-900">{formatPrice(subtotal)}</span>
                    </div>
                    {appliedPromo && promoEligible && (
                      <div className="flex justify-between text-brand-mint font-semibold">
                        <span>
                          Discount (
                          {appliedPromo.discountType === "percentage"
                            ? `${appliedPromo.discountValue}%`
                            : appliedPromo.code}
                          )
                        </span>
                        <span>-{formatPrice(discountAmount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Estimated Shipping</span>
                      <span>
                        {shippingCost === 0 ? (
                          <span className="text-brand-mint font-bold uppercase text-[10px]">
                            FREE
                          </span>
                        ) : (
                          formatPrice(shippingCost)
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm sm:text-base font-heading font-extrabold text-slate-900 pt-1.5 sm:pt-2 border-t border-slate-200">
                      <span>Estimated Total</span>
                      <span className="text-brand-coral">{formatPrice(finalTotal)}</span>
                    </div>
                  </div>

                  {/* Proceed to Shipping Button */}
                  <button
                    onClick={() => setCheckoutStep("checkout")}
                    className="w-full py-3 sm:py-4 px-4 sm:px-6 rounded-xl sm:rounded-2xl bg-brand-coral hover:bg-brand-coral-hover text-white font-heading font-bold text-sm sm:text-base shadow-lg shadow-coral-200/50 flex items-center justify-center gap-2 transition-all active:scale-95 group"
                  >
                    <span>Proceed to Shipping</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] text-slate-400 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>256-Bit SSL Encrypted • 30-Day Money Back</span>
                  </div>
                </div>
              )}
            </>
          )}

          {/* STEP 2: SHIPPING & CHECKOUT FORM */}
          {checkoutStep === "checkout" && (
            <form onSubmit={handlePlaceOrder} className="flex-1 flex flex-col justify-between overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
                {checkoutError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                <div>
                  <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500 mb-2">
                    Contact Information
                  </h4>
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Full Name *"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-yellow"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="email"
                        placeholder="Email Address *"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-yellow"
                      />
                      <input
                        type="tel"
                        placeholder="Phone Number *"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-yellow"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500 mb-2">
                    Shipping Address (India)
                  </h4>
                  <div className="space-y-2">
                    <input
                      type="text"
                      placeholder="Street Address, House/Apartment No. *"
                      required
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-yellow"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="City *"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-yellow"
                      />
                      <input
                        type="text"
                        placeholder="State"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-yellow"
                      />
                      <input
                        type="text"
                        placeholder="PIN Code *"
                        required
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-yellow"
                      />
                    </div>
                    <textarea
                      placeholder="Delivery Notes (Optional, e.g. landmark, gate code)"
                      rows={2}
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-yellow"
                    />
                  </div>
                </div>

                {/* Items Summary Micro-List */}
                <div className="pt-2 border-t border-slate-100">
                  <h4 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-500 mb-1.5">
                    Order Summary ({totalCount} items)
                  </h4>
                  <div className="max-h-28 overflow-y-auto space-y-1.5 pr-1">
                    {cart.map((item) => (
                      <div key={item.id} className="flex items-center justify-between text-[11px] text-slate-600">
                        <span className="truncate max-w-[200px]">
                          {item.quantity}x {item.product.name} ({item.selectedSize})
                        </span>
                        <span className="font-bold text-slate-900">
                          {formatPrice(item.product.price * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bottom Payment Trigger */}
              <div className="p-3.5 sm:p-5 border-t border-slate-100 bg-surface-subtle/80 space-y-3">
                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-bold text-slate-900">{formatPrice(subtotal)}</span>
                  </div>
                  {appliedPromo && promoEligible && (
                    <div className="flex justify-between text-brand-mint font-semibold">
                      <span>Coupon Discount ({appliedPromo.code})</span>
                      <span>-{formatPrice(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>
                      {shippingCost === 0 ? (
                        <span className="text-brand-mint font-bold uppercase text-[10px]">FREE</span>
                      ) : (
                        formatPrice(shippingCost)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-heading font-extrabold text-slate-900 pt-1.5 border-t border-slate-200">
                    <span>Total Amount</span>
                    <span className="text-brand-coral">{formatPrice(finalTotal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-xl sm:rounded-2xl bg-brand-coral hover:bg-brand-coral-hover text-white font-heading font-bold text-sm sm:text-base shadow-lg shadow-coral-200/50 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-75 disabled:pointer-events-none"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Securing Order...</span>
                    </>
                  ) : (
                    <>
                      <span>Place Order • {formatPrice(finalTotal)}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: ORDER SUCCESS CONFIRMATION */}
          {checkoutStep === "success" && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-sm">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <span className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-mono font-bold mb-2">
                  Order #{completedOrder?.orderNumber}
                </span>
                <h3 className="font-heading font-bold text-xl text-slate-900">
                  Thank You for Your Order!
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                  We are preparing your package. A confirmation details receipt has been prepared for{" "}
                  <strong className="text-slate-700">{customerEmail}</strong>.
                </p>
              </div>

              <div className="w-full max-w-xs p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1.5 text-left">
                <div className="flex justify-between text-slate-600">
                  <span>Customer:</span>
                  <span className="font-semibold text-slate-900">{customerName}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Deliver to:</span>
                  <span className="font-semibold text-slate-900 truncate max-w-[170px]">
                    {city}, {postalCode}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600 pt-1.5 border-t border-slate-200">
                  <span className="font-bold text-slate-900">Verified Total:</span>
                  <span className="font-heading font-extrabold text-brand-coral">
                    {formatPrice(completedOrder?.totalAmount ?? finalTotal)}
                  </span>
                </div>
              </div>

              <button
                onClick={handleClose}
                className="w-full max-w-xs py-3 px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-heading font-bold text-xs shadow-md transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};

