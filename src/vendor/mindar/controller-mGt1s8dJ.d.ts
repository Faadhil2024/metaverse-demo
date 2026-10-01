declare function environment(): { set(name: string, value: boolean | number): void };
declare function setBackend(name: string): Promise<boolean>;
declare function ready(): Promise<void>;
export { environment as as, setBackend as iI, ready as iB };
