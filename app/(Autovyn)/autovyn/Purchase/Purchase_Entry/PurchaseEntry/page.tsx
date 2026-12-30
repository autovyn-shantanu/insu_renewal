"use client"
import { useEffect } from "react";
import { useFormData } from "../Context/FormDataContext";
import Form from "../_form";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";



const Purchase = () => {
const user=useCurrentUser()

  const { formData1, setFormData1 } = useFormData();

  return (
    <Form flagno="1" heading="Purchase"/>
  );
};

export default Purchase;
