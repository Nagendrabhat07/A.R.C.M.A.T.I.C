class SDKLifecycle {

    private initialized: boolean = false;

    public start(): void {

        if (this.initialized) {
            return;
        }

        this.initialized = true;
    }

    public stop(): void {

        if (!this.initialized) {
            return;
        }

        this.initialized = false;
    }

    public isInitialized(): boolean {
        return this.initialized;
    }
}

export default SDKLifecycle;