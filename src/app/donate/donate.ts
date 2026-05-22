import { Component, signal, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

// ─── Paystack amount presets (displayed in Naira, sent in kobo) ──────────────
export interface AmountPreset {
  label: string;
  value: number; // NGN naira value
}

@Component({
  selector: 'app-donate',
  standalone: false,
  templateUrl: './donate.html',
  styleUrl: './donate.css',
})
export class Donate {
  // ── Form state signals ────────────────────────────────────────────────────
  public readonly donorName = signal('');
  public readonly donorEmail = signal('');
  public readonly customAmountInput = signal('');
  public readonly selectedPreset = signal<number | null>(5000); // default ₦5,000
  public readonly isCustom = signal(false);

  // ── UI state signals ──────────────────────────────────────────────────────
  public readonly isProcessing = signal(false);
  public readonly successRef = signal<string | null>(null);
  public readonly errorMessage = signal<string | null>(null);

  // ── Preset donation tiers ─────────────────────────────────────────────────
  public readonly presets: AmountPreset[] = [
    { label: '₦1,000', value: 1000 },
    { label: '₦5,000', value: 5000 },
    { label: '₦10,000', value: 10000 },
    { label: '₦25,000', value: 25000 },
  ];

  constructor(@Inject(PLATFORM_ID) private platformId: Object) {}

  // ── Preset selection ──────────────────────────────────────────────────────
  public selectPreset(value: number): void {
    this.selectedPreset.set(value);
    this.isCustom.set(false);
    this.customAmountInput.set('');
    this.errorMessage.set(null);
  }

  public activateCustom(): void {
    this.selectedPreset.set(null);
    this.isCustom.set(true);
    this.errorMessage.set(null);
  }

  // ── Derive final amount (naira) ───────────────────────────────────────────
  private getAmountNaira(): number {
    if (this.isCustom()) {
      return parseFloat(this.customAmountInput()) || 0;
    }
    return this.selectedPreset() ?? 0;
  }

  // ── Unique transaction reference ──────────────────────────────────────────
  private generateRef(): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1_000_000);
    return `SP-${timestamp}-${random}`;
  }

  // ── Validation ────────────────────────────────────────────────────────────
  private validate(): string | null {
    if (!this.donorName().trim()) return 'Please enter your full name.';
    if (!this.donorEmail().trim() || !this.donorEmail().includes('@'))
      return 'Please enter a valid email address.';
    const amount = this.getAmountNaira();
    if (!amount || amount < 100) return 'Minimum donation amount is ₦100.';
    return null;
  }

  // ── Main Paystack trigger ─────────────────────────────────────────────────
  public payWithPaystack(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const validationError = this.validate();
    if (validationError) {
      this.errorMessage.set(validationError);
      return;
    }

    this.errorMessage.set(null);
    this.isProcessing.set(true);

    const amountKobo = Math.round(this.getAmountNaira() * 100);
    const ref = this.generateRef();

    try {
      // Access Paystack global object loaded via CDN
      const PaystackPop = (window as any).PaystackPop;
      if (!PaystackPop) {
        this.errorMessage.set(
          'Payment gateway failed to load. Please refresh the page and try again.'
        );
        this.isProcessing.set(false);
        return;
      }

      const handler = PaystackPop.setup({
        // ⚠️  Replace with your actual Paystack public key
        key: 'pk_test_YOUR_PAYSTACK_PUBLIC_KEY_HERE',
        email: this.donorEmail(),
        amount: amountKobo,
        currency: 'NGN',
        ref,
        label: 'SHE-Pioneers Donation',
        metadata: {
          custom_fields: [
            {
              display_name: 'Donor Name',
              variable_name: 'donor_name',
              value: this.donorName(),
            },
            {
              display_name: 'Donation Amount (NGN)',
              variable_name: 'donation_amount_ngn',
              value: this.getAmountNaira(),
            },
          ],
        },
        callback: (response: any) => {
          this.isProcessing.set(false);
          this.successRef.set(response.reference ?? ref);
        },
        onClose: () => {
          this.isProcessing.set(false);
        },
      });

      handler.openIframe();
    } catch (err) {
      this.isProcessing.set(false);
      this.errorMessage.set(
        'An unexpected error occurred. Please try again later.'
      );
    }
  }

  // ── Reset form after success ──────────────────────────────────────────────
  public resetForm(): void {
    this.donorName.set('');
    this.donorEmail.set('');
    this.customAmountInput.set('');
    this.selectedPreset.set(5000);
    this.isCustom.set(false);
    this.successRef.set(null);
    this.errorMessage.set(null);
  }

  // ── Formatted display of selected amount ─────────────────────────────────
  public get formattedAmount(): string {
    const amount = this.getAmountNaira();
    if (!amount) return '₦0';
    return `₦${amount.toLocaleString('en-NG')}`;
  }
}
