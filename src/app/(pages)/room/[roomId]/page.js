import React from "react";
import ChatRoom from "../../../_components/chat/page";
import ClientWrapper from '../../../../components/ClientWrapper';

export default async function Page({ params }) {
  // Wait for params to be available
  const resolvedParams = await Promise.resolve(params);
  const roomId = resolvedParams?.roomId;

  // Validate room ID
  if (!roomId || typeof roomId !== 'string') {
    return <div>Invalid Room ID</div>;
  }

  return (
    <ClientWrapper>
      <ChatRoom roomId={roomId} />
    </ClientWrapper>
  );
}
