import { RouterProvider } from "react-router";
import { AuthProvider } from "./context/AuthContext";
import { UnreadProvider } from "./context/UnreadContext";
import { CompanyProvider } from "./context/CompanyContext";
import { RealtimeProvider } from "./context/RealtimeContext";
import { router } from "./routes";

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <UnreadProvider>
          <CompanyProvider>
            <RouterProvider router={router} />
          </CompanyProvider>
        </UnreadProvider>
      </RealtimeProvider>
    </AuthProvider>
  );
}