import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, formatDistanceToNow, differenceInDays } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateString: string): string {
  return format(new Date(dateString), "dd MMM yyyy");
}

export function formatDateTime(dateString: string): string {
  return format(new Date(dateString), "dd MMM yyyy, HH:mm");
}

export function formatRelativeTime(dateString: string): string {
  return formatDistanceToNow(new Date(dateString), { addSuffix: true });
}

export function getDaysUntilExpiry(expiryDate: string): number {
  return differenceInDays(new Date(expiryDate), new Date());
}

export function getExpiryStatus(expiryDate: string): {
  label: string;
  variant: "default" | "secondary" | "destructive" | "outline";
  daysLeft: number;
} {
  const days = getDaysUntilExpiry(expiryDate);
  if (days < 0) return { label: "Expired", variant: "destructive", daysLeft: days };
  if (days <= 7) return { label: `${days}d left`, variant: "destructive", daysLeft: days };
  if (days <= 30) return { label: `${days}d left`, variant: "secondary", daysLeft: days };
  return { label: `${days}d left`, variant: "default", daysLeft: days };
}

export function generateInvoiceNumber(): string {
  const year = new Date().getFullYear();
  const random = Math.floor(Math.random() * 90000) + 10000;
  return `KCC-${year}-${random}`;
}

export function calculateTax(amount: number, taxRate = 18): number {
  return Math.round((amount * taxRate) / 100 * 100) / 100;
}

export function validateRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  const crypto = require("crypto");
  const body = orderId + "|" + paymentId;
  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(body.toString())
    .digest("hex");
  return expectedSignature === signature;
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .trim();
}
