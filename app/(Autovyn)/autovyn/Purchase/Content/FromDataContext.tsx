
"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  ReactNode,
  Dispatch,
  SetStateAction,
} from "react";

// ==========================================
// PO_MST TYPE
// ==========================================


export interface PO_MST {
  TRAN_ID: number | null;
  TRAN_TYPE: number;
  DOC_NO: string;
  DOC_DATE: string;
  REF_TRAN_ID: number | null;
  LINKED_PO_TRAN_ID: number | null;
  SOURCE_TYPE: number | null;

  REQUEST_TYPE: number | null;
  FOR_EMPLOYEE: string | null;
  DEPARTMENT_ID: number | null;
  BRANCH_ID: number | null;
  DELIVERY_BRANCH_ID: number | null;
  REQUESTED_BY: string | null;
  ASSET_CATEGORY_ID: number | null;

  VENDOR_ID: number | null;
  VENDOR_NAME: string | null;
  VENDOR_CONTACT_NAME: string | null;
  VENDOR_MOBILE: string | null;
  VENDOR_EMAIL: string | null;
  VENDOR_GSTIN: string | null;
  VENDOR_ADDRESS: string | null;

  PAYMENT_TERMS: string | null;
  DELIVERY_TERMS: string | null;
  EXPECTED_DELIVERY_DATE: string | null;
  TERMS_MODE: number;
  TERMS_TEXT: string | null;

  SUB_TOTAL: number;
  DISCOUNT_AMOUNT: number;
  TAXABLE_AMOUNT: number;
  GST_AMOUNT: number;
  ROUND_OFF: number;
  NET_AMOUNT: number;

  DOC_STATUS: number;

  APPR_1_CODE: string | null;
  APPR_1_STATUS: number | null;
  APPR_1_DATE: string | null;
  APPR_1_REMARK: string | null;

  APPR_2_CODE: string | null;
  APPR_2_STATUS: number | null;
  APPR_2_DATE: string | null;
  APPR_2_REMARK: string | null;

  APPR_3_CODE: string | null;
  APPR_3_STATUS: number | null;
  APPR_3_DATE: string | null;
  APPR_3_REMARK: string | null;

  NEXT_LEVEL_APPR_CODE: string | null;
  CURRENT_APPR_LEVEL: number;
  TOTAL_APPR_LEVELS: number;
  APPR_SLA_HOURS: number | null;
  APPR_PENDING_SINCE: string | null;
  APPROVED_AT: string | null;

  VENDOR_ACK_STATUS: number | null;
  VENDOR_ACK_DATE: string | null;

  SENT_WA_VENDOR_AT: string | null;
  SENT_MAIL_VENDOR_AT: string | null;
  SENT_WA_APPROVER_AT: string | null;
  SENT_MAIL_APPROVER_AT: string | null;
  SENT_MANUAL_AT: string | null;

  INVOICE_NO: string | null;
  INVOICE_DATE: string | null;
  GRN_CHECKS_DONE: boolean;

  TOTAL_RECEIVED_QTY: number;
  TOTAL_RETURN_QTY: number;
  TOTAL_PENDING_QTY: number;
  STOCK_IN_STATUS: number;
  STOCK_IN_DATE: string | null;

  REMARK: string | null;
  DOCUMENT_PATH: string[] | null;

  LOC_CODE: number | null;
  CREATED_BY: string | null;
  CREATED_AT?: string | null;
  MODIFIED_BY: string | null;
  MODIFIED_AT: string | null;
  Export_Type: number;
}


// ==========================================
// PO_DTL TYPE
// ==========================================

export interface PO_DTL {
  UTD?: number | null;
  TRAN_ID: number | null;
  SR_NO: number;
  REF_DTL_ID: number | null;

  CATEGORY_ID: number | null;
  CATEGORY_NAME: string | null;
  SUB_CATEGORY_ID: number | null;
  SUB_CATEGORY_NAME: string | null;

  ITEM_ID: number | null;
  ITEM_CODE: string | null;
  ITEM_NAME: string | null;
  ITEM_DESC: string | null;
  ITEM_TYPE: string | null;
  HSN_CODE: string | null;
  OTHER_ITEM: string | null;
  IS_OTHER_ITEM: boolean;
  UOM: string | null;

  REQUEST_QTY: number;
  APPROVED_QTY: number;
  ORDER_QTY: number;
  RECEIVED_QTY: number;
  RETURN_QTY: number;
  SHORT_QTY: number;
  ACCEPTED_QTY: number;
  PENDING_QTY: number;

  ESTIMATED_RATE: number | null;
  RATE: number;
  DISCOUNT: number;
  DISCOUNT_AMOUNT: number;
  TAXABLE_AMOUNT: number;
  GST_PERCT: number;
  GST_AMOUNT: number;
  TOTAL_AMOUNT: number;

  AVAILABLE_STOCK: number;
  MIN_STOCK: number;
  MAX_STOCK: number;

  EXPECTED_DATE: string | null;
  RECEIVED_DATE: string | null;

  RETURN_REASON: string | null;
  REMARK: string | null;

  RATE_CONTRACT_ID: number | null;
  CONTRACT_RATE: number | null;
  LAST_PURCHASE_RATE: number | null;

  CREATED_BY: string | null;
  CREATED_AT?: string | null;
  Export_Type: number;
}

// ==========================================
// MAIN FORM DATA TYPE
// ==========================================

export interface PurchaseRequestFormData {
  PO_MST: PO_MST;
  PO_DTL: PO_DTL[];
}

// ==========================================
// INITIAL MASTER
// ==========================================
export const TRANSACTION_TYPES = {
  PURCHASE_REQUEST: 1,
  PURCHASE_ORDER: 2,
  GRN: 3,
} as const;

export const initialPOMst = (
  tranType: number = TRANSACTION_TYPES.PURCHASE_REQUEST
): PO_MST => ({
  TRAN_ID: null,
  TRAN_TYPE: tranType,
  DOC_NO: "",
  DOC_DATE: new Date().toISOString().slice(0, 10),
  REF_TRAN_ID: null,
  LINKED_PO_TRAN_ID: null,
  SOURCE_TYPE: null,
  REQUEST_TYPE: null,
  FOR_EMPLOYEE: null,
  DEPARTMENT_ID: null,
  BRANCH_ID: null,
  DELIVERY_BRANCH_ID: null,
  REQUESTED_BY: null,
  ASSET_CATEGORY_ID: null,

  VENDOR_ID: null,
  VENDOR_NAME: null,
  VENDOR_CONTACT_NAME: null,
  VENDOR_MOBILE: null,
  VENDOR_EMAIL: null,
  VENDOR_GSTIN: null,
  VENDOR_ADDRESS: null,

  PAYMENT_TERMS: null,
  DELIVERY_TERMS: null,
  EXPECTED_DELIVERY_DATE: null,
  TERMS_MODE: 1,
  TERMS_TEXT: null,

  SUB_TOTAL: 0,
  DISCOUNT_AMOUNT: 0,
  TAXABLE_AMOUNT: 0,
  GST_AMOUNT: 0,
  ROUND_OFF: 0,
  NET_AMOUNT: 0,

  DOC_STATUS: 0,

  APPR_1_CODE: null,
  APPR_1_STATUS: null,
  APPR_1_DATE: null,
  APPR_1_REMARK: null,

  APPR_2_CODE: null,
  APPR_2_STATUS: null,
  APPR_2_DATE: null,
  APPR_2_REMARK: null,

  APPR_3_CODE: null,
  APPR_3_STATUS: null,
  APPR_3_DATE: null,
  APPR_3_REMARK: null,

  NEXT_LEVEL_APPR_CODE: null,
  CURRENT_APPR_LEVEL: 0,
  TOTAL_APPR_LEVELS: 0,
  APPR_SLA_HOURS: null,
  APPR_PENDING_SINCE: null,
  APPROVED_AT: null,

  VENDOR_ACK_STATUS: null,
  VENDOR_ACK_DATE: null,

  SENT_WA_VENDOR_AT: null,
  SENT_MAIL_VENDOR_AT: null,
  SENT_WA_APPROVER_AT: null,
  SENT_MAIL_APPROVER_AT: null,
  SENT_MANUAL_AT: null,

  INVOICE_NO: null,
  INVOICE_DATE: null,
  GRN_CHECKS_DONE: false,

  TOTAL_RECEIVED_QTY: 0,
  TOTAL_RETURN_QTY: 0,
  TOTAL_PENDING_QTY: 0,
  STOCK_IN_STATUS: 0,
  STOCK_IN_DATE: null,

  REMARK: null,
  DOCUMENT_PATH: null,

  LOC_CODE: null,
  CREATED_BY: null,
  MODIFIED_BY: null,
  MODIFIED_AT: null,
  Export_Type: 1,
});

// ==========================================
// INITIAL DETAIL ROW
// ==========================================

export const initialPODtl = (
  srNo: number = 1,
  createdBy: string | null = null,
): PO_DTL => ({
  TRAN_ID: null,
  SR_NO: srNo,
  REF_DTL_ID: null,

  CATEGORY_ID: null,
  CATEGORY_NAME: null,
  SUB_CATEGORY_ID: null,
  SUB_CATEGORY_NAME: null,

  ITEM_ID: null,
  ITEM_CODE: null,
  ITEM_NAME: null,
  ITEM_DESC: null,
  ITEM_TYPE: null,
  HSN_CODE: null,
  OTHER_ITEM: null,
  IS_OTHER_ITEM: false,
  UOM: null,

  REQUEST_QTY: 1,
  APPROVED_QTY: 0,
  ORDER_QTY: 0,
  RECEIVED_QTY: 0,
  RETURN_QTY: 0,
  SHORT_QTY: 0,
  ACCEPTED_QTY: 0,
  PENDING_QTY: 0,

  ESTIMATED_RATE: null,
  RATE: 0,
  DISCOUNT: 0,
  DISCOUNT_AMOUNT: 0,
  TAXABLE_AMOUNT: 0,
  GST_PERCT: 0,
  GST_AMOUNT: 0,
  TOTAL_AMOUNT: 0,

  AVAILABLE_STOCK: 0,
  MIN_STOCK: 0,
  MAX_STOCK: 0,

  EXPECTED_DATE: null,
  RECEIVED_DATE: null,

  RETURN_REASON: null,
  REMARK: null,

  RATE_CONTRACT_ID: null,
  CONTRACT_RATE: null,
  LAST_PURCHASE_RATE: null,

  CREATED_BY: createdBy,
  Export_Type: 1,
});

// ==========================================
// CONTEXT TYPE
// ==========================================

interface FormDataContextType {
  formData: PurchaseRequestFormData;

  setFormData: Dispatch<
    SetStateAction<PurchaseRequestFormData>
  >;

  updateMaster: (name: keyof PO_MST, value: any) => void;

  updateDetail: (
    index: number,
    name: keyof PO_DTL,
    value: any,
  ) => void;

  addDetail: () => void;

  removeDetail: (index: number) => void;

  resetForm: () => void;

  loadFormData: (data: PurchaseRequestFormData) => void;
}

// ==========================================
// CREATE CONTEXT
// ==========================================

const FormDataContext = createContext<
  FormDataContextType | undefined
>(undefined);

// ==========================================
// PROVIDER
// ==========================================

export const FormDataProvider = ({
  children,
  tranType = TRANSACTION_TYPES.PURCHASE_REQUEST,
}: {
  children: ReactNode;
  tranType?: number;
}) => {
const [formData, setFormData] =
  useState<PurchaseRequestFormData>(() => ({
    PO_MST: initialPOMst(tranType),
    PO_DTL: [initialPODtl()],
  }));
  // Update PO_MST field
  const updateMaster = useCallback(
    (name: keyof PO_MST, value: any) => {
      setFormData((prev) => ({
        ...prev,
        PO_MST: {
          ...prev.PO_MST,
          [name]: value,
        },
      }));
    },
    [],
  );
  useEffect(() => {
  setFormData((prev) => ({
    ...prev,
    PO_MST: {
      ...prev.PO_MST,
      TRAN_TYPE: tranType,
    },
  }));
}, [tranType]);

  // Update PO_DTL row field
  const updateDetail = useCallback(
    (
      index: number,
      name: keyof PO_DTL,
      value: any,
    ) => {
      setFormData((prev) => ({
        ...prev,
        PO_DTL: prev.PO_DTL.map((item, i) =>
          i === index
            ? {
                ...item,
                [name]: value,
              }
            : item,
        ),
      }));
    },
    [],
  );

  // Add new detail row
  const addDetail = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      PO_DTL: [
        ...prev.PO_DTL,
        initialPODtl(
          prev.PO_DTL.length + 1,
          prev.PO_MST.CREATED_BY,
        ),
      ],
    }));
  }, []);

  // Remove detail row and reassign SR_NO
  const removeDetail = useCallback((index: number) => {
    setFormData((prev) => {
      const updatedDetails = prev.PO_DTL
        .filter((_, i) => i !== index)
        .map((item, i) => ({
          ...item,
          SR_NO: i + 1,
        }));

      return {
        ...prev,
        PO_DTL:
          updatedDetails.length > 0
            ? updatedDetails
            : [initialPODtl(1, prev.PO_MST.CREATED_BY)],
      };
    });
  }, []);

  // Reset complete form
const resetForm = useCallback(() => {
  setFormData({
    PO_MST: initialPOMst(tranType),
    PO_DTL: [initialPODtl()],
  });
}, [tranType]);

  // Load existing record for edit
 const loadFormData = useCallback(
  (data: PurchaseRequestFormData) => {
    setFormData({
      PO_MST: {
        ...initialPOMst(tranType),
        ...data.PO_MST,
        TRAN_TYPE: data.PO_MST.TRAN_TYPE ?? tranType,
      },
      PO_DTL:
        data.PO_DTL?.length > 0
          ? data.PO_DTL.map((item, index) => ({
              ...initialPODtl(index + 1),
              ...item,
            }))
          : [initialPODtl()],
    });
  },
  [tranType],
);

  return (
    <FormDataContext.Provider
      value={{
        formData,
        setFormData,
        updateMaster,
        updateDetail,
        addDetail,
        removeDetail,
        resetForm,
        loadFormData,
      }}
    >
      {children}
    </FormDataContext.Provider>
  );
};

// ==========================================
// CUSTOM HOOK
// ==========================================

export const useFormData = () => {
  const context = useContext(FormDataContext);

  if (!context) {
    throw new Error(
      "useFormData must be used inside FormDataProvider",
    );
  }

  return context;
};
