import AsyncStorage from '@react-native-async-storage/async-storage';
import { SessionManager } from './sessionManager';

const PRODUCT_KEY_CACHE = 'product_key_activation';
const EDGE_FUNCTION_BASE = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/manage-product-key`;

interface ActivationData {
  productKey: string;
  deviceId: string;
  expiresAt: string;
  activatedAt: string;
  lastValidated: string;
}

interface KeyCheckResult {
  active: boolean;
  productKey?: string;
  expiresAt?: string;
}

interface ActivateResult {
  success: boolean;
  productKey?: string;
  expiresAt?: string;
  error?: string;
}

interface RecoverResult {
  success: boolean;
  keys?: Array<{
    maskedKey: string;
    expiresAt: string;
    isActive: boolean;
  }>;
  error?: string;
}

const headers = {
  Authorization: `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
};

export class ProductKeyService {
  private static cachedActivation: ActivationData | null = null;

  static async hasActiveKey(): Promise<boolean> {
    const activation = await this.getCachedActivation();
    if (!activation) return false;

    if (new Date(activation.expiresAt) < new Date()) {
      await this.clearCache();
      return false;
    }

    const lastValidated = new Date(activation.lastValidated);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (lastValidated < oneDayAgo) {
      const serverCheck = await this.checkDeviceActivation();
      if (!serverCheck.active) {
        await this.clearCache();
        return false;
      }
      await this.updateLastValidated();
    }

    return true;
  }

  static async checkDeviceActivation(): Promise<KeyCheckResult> {
    try {
      const deviceId = await SessionManager.getDeviceId();
      const response = await fetch(EDGE_FUNCTION_BASE, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'check', device_id: deviceId }),
      });

      if (!response.ok) return { active: false };

      const data = await response.json();
      if (data.active) {
        await this.saveActivation({
          productKey: data.product_key,
          deviceId,
          expiresAt: data.expires_at,
          activatedAt: data.activated_at,
          lastValidated: new Date().toISOString(),
        });
      }
      return {
        active: data.active,
        productKey: data.product_key,
        expiresAt: data.expires_at,
      };
    } catch {
      return { active: false };
    }
  }

  static async activateKey(productKey: string): Promise<ActivateResult> {
    try {
      const deviceId = await SessionManager.getDeviceId();
      const response = await fetch(EDGE_FUNCTION_BASE, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'activate',
          product_key: productKey.replace(/\s/g, '').toUpperCase(),
          device_id: deviceId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Activation failed' };
      }

      await this.saveActivation({
        productKey: data.product_key,
        deviceId,
        expiresAt: data.expires_at,
        activatedAt: data.activated_at,
        lastValidated: new Date().toISOString(),
      });

      return {
        success: true,
        productKey: data.product_key,
        expiresAt: data.expires_at,
      };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }

  static async activateByPaymentReference(
    paymentReference: string
  ): Promise<ActivateResult> {
    try {
      const deviceId = await SessionManager.getDeviceId();
      const response = await fetch(EDGE_FUNCTION_BASE, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'activate-by-reference',
          payment_reference: paymentReference,
          device_id: deviceId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Activation failed' };
      }

      await this.saveActivation({
        productKey: data.product_key,
        deviceId,
        expiresAt: data.expires_at,
        activatedAt: data.activated_at,
        lastValidated: new Date().toISOString(),
      });

      return {
        success: true,
        productKey: data.product_key,
        expiresAt: data.expires_at,
      };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }

  static async deactivateKey(): Promise<boolean> {
    try {
      const activation = await this.getCachedActivation();
      if (!activation) return false;

      const deviceId = await SessionManager.getDeviceId();
      const response = await fetch(EDGE_FUNCTION_BASE, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'deactivate',
          product_key: activation.productKey,
          device_id: deviceId,
        }),
      });

      if (response.ok) {
        await this.clearCache();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  static async recoverKeys(email: string): Promise<RecoverResult> {
    try {
      const response = await fetch(EDGE_FUNCTION_BASE, {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'recover', email }),
      });

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Recovery failed' };
      }

      return { success: true, keys: data.keys };
    } catch {
      return { success: false, error: 'Network error. Please try again.' };
    }
  }

  static async getCachedActivation(): Promise<ActivationData | null> {
    if (this.cachedActivation) return this.cachedActivation;

    try {
      const cached = await AsyncStorage.getItem(PRODUCT_KEY_CACHE);
      if (!cached) return null;
      this.cachedActivation = JSON.parse(cached);
      return this.cachedActivation;
    } catch {
      return null;
    }
  }

  private static async saveActivation(data: ActivationData): Promise<void> {
    this.cachedActivation = data;
    await AsyncStorage.setItem(PRODUCT_KEY_CACHE, JSON.stringify(data));
  }

  private static async updateLastValidated(): Promise<void> {
    const activation = await this.getCachedActivation();
    if (!activation) return;
    activation.lastValidated = new Date().toISOString();
    await this.saveActivation(activation);
  }

  static async clearCache(): Promise<void> {
    this.cachedActivation = null;
    await AsyncStorage.removeItem(PRODUCT_KEY_CACHE);
  }
}
