"use client";

import { disconnectApp } from "../actions";

export function DisconnectButton({ id, name }: { id: number; name: string }) {
  return (
    <form
      action={disconnectApp.bind(null, id)}
      onSubmit={(e) => {
        if (!confirm(`Disconnect ${name}? It will have to be connected again to use the log.`)) e.preventDefault();
      }}
    >
      <button type="submit" className="link-button">
        Disconnect
      </button>
    </form>
  );
}
