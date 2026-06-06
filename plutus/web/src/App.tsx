import { Layout } from "./components/Layout";
import { useHashRoute } from "./components/router";
import { Dashboard } from "./pages/Dashboard";
import { Accounts } from "./pages/Accounts";
import { Transactions } from "./pages/Transactions";
import { Agent } from "./pages/Agent";
import { DataDividend } from "./pages/DataDividend";
import { Settings } from "./pages/Settings";

export function App() {
  const route = useHashRoute();
  const base = "/" + (route.split("/")[1] ?? "");

  let page;
  switch (base) {
    case "/accounts":
      page = <Accounts />;
      break;
    case "/transactions":
      page = <Transactions />;
      break;
    case "/agent":
      page = <Agent />;
      break;
    case "/dividend":
      page = <DataDividend />;
      break;
    case "/settings":
      page = <Settings />;
      break;
    default:
      page = <Dashboard />;
  }

  return <Layout>{page}</Layout>;
}
