import { lazy } from 'react';
import { createBrowserRouter, type RouteObject, RouterProvider } from 'react-router-dom';

import { AppLayout } from '@/components/layout/AppLayout';
import { ToolLayout } from '@/components/layout/ToolLayout';
import { ErrorPage } from '@/pages/ErrorPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { toolRegistry } from '@/tools/registry';

/**
 * One route per registered tool: `/tools/<slug>`. Each tool is code-split via
 * `React.lazy`, so its code is only downloaded when the tool is opened.
 * `lazy()` is called once per tool at module scope (never during render).
 */
const toolRoutes: RouteObject[] = toolRegistry.map((tool) => {
  const ToolComponent = lazy(tool.load);
  return {
    path: `tools/${tool.slug}`,
    element: (
      <ToolLayout tool={tool}>
        <ToolComponent />
      </ToolLayout>
    ),
  };
});

const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      {
        // Pathless boundary: errors render inside the layout, keeping header/footer.
        errorElement: <ErrorPage />,
        children: [
          { index: true, element: <HomePage /> },
          ...toolRoutes,
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
