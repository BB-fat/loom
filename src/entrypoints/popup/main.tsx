import React from "react";
import "@/assets/tailwind.css";
import ReactDOM from "react-dom/client";
import App from "@/popup/App.tsx";
import "@ant-design/v5-patch-for-react-19";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
