import { type RefObject, useEffect, useRef } from 'react';

export function useLeaveController(): RefObject<AbortController> {
  const controller = useRef(new AbortController());

  useEffect(() => {
    const screenController = new AbortController();
    controller.current = screenController;

    return () => screenController.abort();
  }, []);

  return controller;
}
