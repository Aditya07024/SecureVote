import { io } from 'socket.io-client';

const socket = io('/', { autoConnect: false });

const connectSocket = () => {
  if (!socket.connected) {
    socket.connect();
  }
};

const disconnectSocket = () => {
  if (socket.connected) {
    socket.disconnect();
  }
};

export { connectSocket, disconnectSocket, socket };
