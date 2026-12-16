import MyDataHelps, { EventName } from '@careevolution/mydatahelps-js';
import { DependencyList, useEffect, useRef } from 'react';
import debounce from 'lodash/debounce';

export function useInitializeView(initialize: (event?: EventName) => void, additionalEvents?: EventName[], dependencies?: DependencyList): void {
    const initialized = useRef<boolean>(false);

    useEffect(() => {
        const debouncedInitialize = debounce((event?: EventName) => {
            initialized.current = true;
            initialize(event);
        }, 500);

        if (!initialized.current) {
            debouncedInitialize();
        } else {
            initialize();
        }

        const eventNames: EventName[] = ['applicationDidBecomeVisible', ...(additionalEvents ?? [])];
        const eventListeners = eventNames.map(eventName => {
            const listener = () => debouncedInitialize(eventName);
            MyDataHelps.on(eventName, listener);
            return { eventName, listener };
        });

        return () => {
            debouncedInitialize.cancel();
            eventListeners.forEach(({ eventName, listener }) => {
                MyDataHelps.off(eventName, listener);
            });
        };
    }, dependencies ?? []);
}