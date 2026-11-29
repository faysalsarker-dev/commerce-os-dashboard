import { createBrowserRouter } from "react-router"
import { createElement } from "react"
import AuthLayout from "../layout/authLayout/AuthLayout"
import Login from "../pages/auth/Login"
import ForgotPassword from "../pages/auth/ForgotPassword"
import AppLayout from "../layout/appLayout/AppLayout"
import NotFoundPage from "../pages/error/NotFoundPage"
import { AuthWrapper, GuestWrapper } from "./wrappers"
import { generateRoutes } from "./generator/generateRoutes"
import { routes } from "./config/routes.config"
import InvoiceReceipt from "../pages/invoice/InvoiceReceipt"
import RefundReceipt from "../pages/refund/RefundReceipt"
import Page from "../pages/root/Page"

export const router = createBrowserRouter([
  {
    path: "/app",
    Component: AuthWrapper(AppLayout),
    errorElement: createElement(NotFoundPage),
    children: generateRoutes(routes),
  },
  {
    path: "/auth",
    Component: GuestWrapper(AuthLayout),
    children: [
      { index: true, Component: Login },
      { path: "login", Component: Login },
      { path: "forgot-password", Component: ForgotPassword },
    ],
  },
  {
    path: "/forgot-password",
    Component: GuestWrapper(AuthLayout),
    children: [{ index: true, Component: ForgotPassword }],
  },

  {
    path: "/invoice",

    Component: InvoiceReceipt,
  },
  {
    path: "/refund-receipt",
    Component: RefundReceipt,
  },

  {
    path: "*",
    Component: NotFoundPage,
  },
  {
    path: "/",
    Component: Page,
  },
])
