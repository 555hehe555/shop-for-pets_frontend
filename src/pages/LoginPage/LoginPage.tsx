import Main from "@/components/layout/Main/Main";
import { LoginForm } from "@/features/auth/components/LoginForm/LoginForm";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
  useDocumentTitle("Вхід");
  const navigate = useNavigate();

  function onLoginSuccessful() {
    navigate(-1);
  }
  return (
    <Main>
      <LoginForm onLoginSuccessful={onLoginSuccessful} />
    </Main>
  );
}
