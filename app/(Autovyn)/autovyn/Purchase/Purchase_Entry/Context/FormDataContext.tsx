import React, { createContext, useState, useContext } from "react";

 

interface FormData1 {
  TRAN_Id: string | null;
  TRAN_TYPE: string | null;
  UTD: string | null;
  DRD_ID: string | null;
  disablesaveupdate:string | null;
  value:string | null;
}

const FormDataContext = createContext<{
  formData1: FormData1;
  setFormData1: React.Dispatch<React.SetStateAction<FormData>>;
}>({
  formData1: {
     TRAN_Id:null,
     TRAN_TYPE:null,
     DRD_ID:null,
      UTD: null,
      disablesaveupdate:null,
      value: null
  },
  setFormData1: () => {},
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
  const [formData1, setFormData1] = useState<FormData1>({
   TRAN_Id:null,
   TRAN_TYPE:null,
   DRD_ID:null,
    UTD: null,
    disablesaveupdate:null,
    value:null
  });
  return (
    <FormDataContext.Provider value={{ formData1, setFormData1 }}>
      {children}
    </FormDataContext.Provider>
  );
};

export default FormDataContext;