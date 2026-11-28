import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type OwnerState = { status: "loading" } | { status: "signed_out" } | { status: "denied"; email: string } | { status: "owner"; session: Session };

export function useOwnerSession(): OwnerState {
  const [state, setState] = useState<OwnerState>({ status: "loading" });
  useEffect(() => {
    let active = true;
    const check = async (session: Session | null) => {
      if (!session) return active && setState({ status: "signed_out" });
      const { data } = await supabase.rpc("is_owner");
      if (!active) return;
      setState(data === true ? { status: "owner", session } : { status: "denied", email: session.user.email ?? "" });
    };
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => void check(session), 0);
    });
    void supabase.auth.getSession().then(({ data }) => check(data.session));
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);
  return state;
}
