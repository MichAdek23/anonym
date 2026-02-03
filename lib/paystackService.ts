export interface PaystackConfig {
  publicKey: string;
  amount: number;
  email: string;
  reference: string;
  callbackUrl: string;
}

export class PaystackService {
  static getPaymentUrl(config: PaystackConfig): string {
    const params = new URLSearchParams({
      key: config.publicKey,
      email: config.email,
      amount: config.amount.toString(),
      ref: config.reference,
      callback_url: config.callbackUrl,
    });

    return `https://checkout.paystack.com/v1?${params.toString()}`;
  }

  static async verifyPayment(
    reference: string,
    secretKey: string
  ): Promise<{ success: boolean; data?: any }> {
    try {
      const response = await fetch(
        `https://api.paystack.co/transaction/verify/${reference}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${secretKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const result = await response.json();

      if (result.status && result.data.status === 'success') {
        return { success: true, data: result.data };
      }

      return { success: false };
    } catch (error) {
      console.error('Error verifying payment:', error);
      return { success: false };
    }
  }
}
