import { useEffect, useRef, useState } from "react";

const useWebSocket = () => {
  const socketRef = useRef(null);
  const [scannedProduct, setScannedProduct] = useState(null);

  useEffect(() => {
    // WebSocket URL (no dbName/deviceId)
    const wsUrl = "ws://localhost:5005/get-scan-product";
    socketRef.current = new WebSocket(wsUrl);

    socketRef.current.onopen = () => {
      console.log("✅ WebSocket connected");
    };

    socketRef.current.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.event === "scanned_product") {
          setScannedProduct(data.product);
          console.log("📦 Received scanned product:", data.product);
        }
      } catch (err) {
        console.error("❌ Error parsing WebSocket message:", err);
      }
    };

    socketRef.current.onclose = () => {
      console.log("❌ WebSocket disconnected");
    };

    socketRef.current.onerror = (err) => {
      console.error("⚠️ WebSocket error:", err);
    };

    return () => {
      socketRef.current?.close();
    };
  }, []);

  return { scannedProduct };
};

export default useWebSocket;
