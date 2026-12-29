"use client";
import { useEffect } from "react";
import { Adrift } from "@/components/layout/adrift";
import { Button, ButtonLink } from "@/components/ui/button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Adrift
      title="We drifted off course"
      action={
        <>
          <Button onClick={() => retry()}>Try again</Button>
          <ButtonLink look="paper" href="/">
            Go home
          </ButtonLink>
        </>
      }
    >
      Something broke on our side. Your trips are safe on this device. Have another go, or head back to the start.
    </Adrift>
  );
}
