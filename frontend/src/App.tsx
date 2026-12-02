import { useEffect, useRef } from "react";
import { Layout } from "./components/Layout";
import { Account } from "./pages/Account";
import { Confirmation } from "./pages/Confirmation";
import { IntakeForm } from "./pages/IntakeForm";
import { StaffList } from "./pages/StaffList";
import { Welcome } from "./pages/Welcome";
import { useRoute } from "./router";
import { IntakeProvider, useIntake } from "./state/intakeStore";

// T011/T051: hash routes from contracts/ui-screens.md. The staff list is a staff view, so it has no SafetyBar.
function Routes() {
  const route = useRoute();
  switch (route) {
    case "form":
      return (
        <Layout applicant>
          <IntakeForm />
        </Layout>
    // Keep the receipt alive while the applicant is still inside the submission
    // flow (confirmation or linking the request to an account). Clear it the
    // moment they move to welcome, form, or the staff view.
    if (
      previousRoute.current === "confirmation" &&
      route !== "confirmation" &&
      route !== "account"
    ) {
    case "confirmation":
      return (
        <Layout applicant>
          <Confirmation />
        </Layout>
      );
    case "account":
      return (
        <Layout applicant>
          <Account />
        </Layout>
      );
    case "staff":
      return (
        <Layout applicant={false}>
          <StaffList />
        </Layout>
      );
    default:
      return (
        <Layout applicant>
          <Welcome />
        </Layout>
      );
  }
}

export default function App() {
  return (
    <IntakeProvider>
      <Routes />
    </IntakeProvider>
  );
}
