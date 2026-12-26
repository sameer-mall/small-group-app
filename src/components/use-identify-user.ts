import { useEffect } from "react";
import { identifyUser } from "@/lib/problem-report";

export function useIdentifyUser({ id, name, email }: { id: string; name: string; email: string }) {
  useEffect(() => {
    identifyUser({ id, name, email });
  }, [id, name, email]);
}
