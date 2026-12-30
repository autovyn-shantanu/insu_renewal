import { useCurrentUser } from "@/app/hooks/use-current-user";
import React, { createContext, useState, useContext } from "react";

interface FormData {
  excel:Boolean | null;
  enq_status:string | number | null;
  // enq_id:string | number | null;
  pdf:string | number | null;
  ENQNO:Boolean | null;
  flag: Boolean | null;
  flag1: Boolean | null;
  flagforquotation: Boolean | null;
  save: Boolean | null;
  mailwhatsup: Boolean | null;
  update: Boolean | null;
  tran_id: string | number | null;
  quotation_date: string | number | null;
  enquiry_no: string | number | null;
  date: string | number | null;
  party_name: string | number | null;
  address: string | number | null;
  whatsApp_no: string | number | null;
  email: string | number | null;
  dse: string | number | null;
  tl: string | number | null;
  remark: string | number | null;
  model: string | number | null;
  variant: string | number | null;
  color: string | number | null;
  quantity: string | number | null;
  rate: string | number | null;
  consumer_offer: number | null;
  corporate_offer: number | null;
  exchange_offer: number | null;
  additional_offer: number | null;
  insurance_amount: number | null;
  rto_amount: number | null;
  mga: number | null;
  ew: number | null;
  ccp: number | null;
  fastag: number | null;
  Auto_card: number | null;
  other_charges: number | null;
  total_price: number | null;
  loc_code: string | number | null;
  create_by: string | number | null;
  Enq_id:string | number | null;
  quotation_no:string | number | null;
  Prefix : string | null;
 
  SaveDisable: Boolean | null;
  setIsLoading:Boolean | null;
}

const FormDataContext = createContext<{
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
}>({
  formData: {
    excel:false,
    enq_status:null,
    // enq_id:null,
    flagforquotation:false,
    ENQNO:false,
    pdf:null,
    save:  false,
    mailwhatsup:  false,
    update:false,
    flag: false,
    flag1: false,
    tran_id: null,
    quotation_date: null,
    enquiry_no: null,
    date: null,
    party_name: null,
    address: null,
    whatsApp_no: null,
    email: null,
    dse: null,
    tl: null,
    remark: null,
    model: null,
    variant: null,
    color: null,
    quantity:"1",
    rate: null,
    consumer_offer: null,
    corporate_offer: null,
    exchange_offer: null,
    additional_offer: null,
    insurance_amount: null,
    rto_amount: null,
    mga: null,
    ew: null,
    ccp: null,
    fastag: null,
    Auto_card: null,
    other_charges: null,
    total_price: null,
    loc_code: null,
    create_by: null,
    Enq_id:null,
   quotation_no:null,
   Prefix:null,
    SaveDisable:  true,
    setIsLoading:null,

  },
  setFormData: () => { },
});

export const useFormData = () => {
  return useContext(FormDataContext);
};

interface FormDataProviderProps {
  children: React.ReactNode;
}

export const FormDataProvider: React.FC<FormDataProviderProps> = ({
  children,
}) => {
  const [formData, setFormData] = useState<FormData>({
    excel:false,
    enq_status:null,
    // enq_id:null,
    flagforquotation:false,
    ENQNO:false,
    pdf:null,
    save:  false,
    mailwhatsup:  false,
    update:false,
    flag: false,
    flag1: false,
    tran_id: null,
    quotation_date: null,
    enquiry_no: null,
    date: null,
    party_name: null,
    address: null,
    whatsApp_no: null,
    email: null,
    dse: null,
    tl: null,
    remark: null,
    model: null,
    variant: null,
    color: null,
    quantity:"1",
    rate: null,
    consumer_offer: null,
    corporate_offer: null,
    exchange_offer: null,
    additional_offer: null,
    insurance_amount: null,
    rto_amount: null,
    mga: null,
    ew: null,
    ccp: null,
    fastag: null,
    Auto_card: null,
    other_charges: null,
    total_price: null,
    loc_code: null,
    create_by: null,
    Enq_id:null,
    quotation_no:null,
    Prefix:null,
    setIsLoading:null,
    SaveDisable:true,

  });

  return (
    <FormDataContext.Provider value={{ formData, setFormData }}>
      {children}
    </FormDataContext.Provider>
  );
};

export default FormDataContext;