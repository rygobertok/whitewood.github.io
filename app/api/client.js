import { jsx as _jsx } from "react/jsx-runtime";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      retry: 1,
      refetchOnWindowFocus: false
    }
  }
});
export const ApiProvider = ({
  children
}) => _jsx(QueryClientProvider, {
  client: queryClient,
  children: children
});