export type CustomerDataRequestPayload = {
  shop_id?: number;
  shop_domain?: string;
  customer?: { id?: number; email?: string; phone?: string };
  orders_requested?: number[];
};

export type CustomerRedactPayload = {
  shop_id?: number;
  shop_domain?: string;
  customer?: { id?: number; email?: string; phone?: string };
  orders_to_redact?: number[];
};

export type ShopRedactPayload = {
  shop_id?: number;
  shop_domain?: string;
};

export type ComplianceResult = {
  acknowledged: true;
  storedCustomerData: false;
  notes: string;
};

export function handleCustomerDataRequest(
  _payload: CustomerDataRequestPayload,
): ComplianceResult {
  return {
    acknowledged: true,
    storedCustomerData: false,
    notes:
      "NativeReel stores no customer personal data. Aggregate widget statistics contain no customer identifiers.",
  };
}

export function handleCustomerRedact(
  _payload: CustomerRedactPayload,
): ComplianceResult {
  return {
    acknowledged: true,
    storedCustomerData: false,
    notes:
      "NativeReel stores no customer personal data, so there is nothing to erase for this customer.",
  };
}

export function shopDomainFromPayload(
  payload: ShopRedactPayload,
  fallbackShop?: string | null,
): string | null {
  return payload.shop_domain || fallbackShop || null;
}
