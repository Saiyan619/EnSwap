import { Buffer } from "buffer";
if (typeof window !== "undefined") {
  window.Buffer = Buffer;
  globalThis.Buffer = Buffer;
}
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { Providers } from "./contexts/Providers.tsx";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import routes from "./contexts/RouteProvider.tsx";
import { Toaster } from "sonner";

const router = createBrowserRouter(routes);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div className="dark w-full">
      <Providers>
        <RouterProvider router={router} />
        <Toaster theme="dark" position="bottom-right" />
      </Providers>
    </div>
  </StrictMode>
);
