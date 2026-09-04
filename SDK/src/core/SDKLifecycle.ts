class SDKLifecycle {

    private initialized: boolean = false;

    public start(): void {

        if (this.initialized) {
            return;
        }

        this.initialized = true;

        console.log("A.R.C.M.A.T.I.C SDK started.");
    }

    public stop(): void {

        if (!this.initialized) {
            return;
        }

        this.initialized = false;

        console.log("A.R.C.M.A.T.I.C SDK stopped.");
    }

    public isInitialized(): boolean {
        return this.initialized;
    }
}

export default SDKLifecycle;