import Main from "@/components/layout/Main/Main";
import { RegistrationForm } from "@/features/auth";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useNavigate } from "react-router-dom";

export default function RegistrationPage() {
  useDocumentTitle("Реєстрація");
  const navigate = useNavigate();

  function onRegistrationSuccessful() {
    navigate(-1);
  }

  return (
    <Main>
      <RegistrationForm onRegistrationSuccessful={onRegistrationSuccessful} />
    </Main>
  );
}
