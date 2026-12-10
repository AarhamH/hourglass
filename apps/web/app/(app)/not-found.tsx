import { NotFoundBody } from "@/components/brand/not-found-body";

export const metadata = { title: "Not found" };

/** In-app 404: the app header is already rendered by the (app) layout. */
export default function AppNotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col">
      <NotFoundBody />
    </div>
  );
}
