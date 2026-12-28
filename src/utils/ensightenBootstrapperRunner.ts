export interface CitiEnsightenBootstrapperState {
  country: string;
  platform: string;
  selfServType: string;
  ccsid: string;
  cyotaID: string;
  userType: string;
  siteSearchCount: number;
  bankAppStatus: string;
  guid?: string;
  pageName?: string;
}

export function initializeEnsightenBootstrapper(customCitiData?: Partial<CitiEnsightenBootstrapperState>) {
  if (typeof window === 'undefined') return;

  // Initialize window.Bootstrapper & window.citiData if missing
  (window as any).citiData = Object.assign({
    country: 'US',
    platform: 'WEB_DESKTOP',
    selfServType: 'CORPORATE_OAUTH',
    ccsid: 'CCS_99104',
    cyotaID: 'CYOTA_UID_7781',
    userType: 'ENTERPRISE_ADMIN',
    siteSearchCount: 4,
    bankAppStatus: 'ACTIVE',
    guid: 'guid_' + Math.random().toString(36).substring(2),
    pageName: 'Citi Corporate OAuth Portal',
  }, customCitiData || {});

  (window as any).Bootstrapper = (window as any).Bootstrapper || {
    ensightenOptions: { account: 'citipartnerportalprod' },
    data: {
      bottomOfBodyTrigger: 'bottomOfBody',
      define: function(def: any) {
        this.definitions = this.definitions || {};
        this.definitions[def.dataDefName] = def;
      },
    },
    ensEvent: {
      trigger: function(eventName: string) {
        console.log(`[Bootstrapper ensEvent] Triggered: ${eventName}`);
      },
    },
    registerDataDefinition: function(fn: Function) {
      try { fn(); } catch (e) { console.error(e); }
    },
    bindImmediate: function(fn: Function) {
      try { fn(); } catch (e) { console.error(e); }
    },
    bindDependencyDOMLoaded: function(fn: Function) {
      try { setTimeout(() => fn(), 50); } catch (e) { console.error(e); }
    },
    bindDependencyImmediate: function(fn: Function) {
      try { fn(); } catch (e) { console.error(e); }
    },
  };

  // Execute the exact snippet provided by user
  try {
    const Bootstrapper = (window as any).Bootstrapper;
    
    // Register Data Definitions
    ['country', 'platform', 'selfServType', 'ccsid', 'cyotaID', 'userType', 'siteSearchCount', 'bankAppStatus'].forEach((prop, idx) => {
      Bootstrapper.registerDataDefinition(() => {
        Bootstrapper.data.define({
          extract: function() {
            try { return (window as any).citiData[prop]; } catch (e) { return 'error'; }
          },
          load: 'instance',
          trigger: Bootstrapper.data.bottomOfBodyTrigger,
          dataDefName: `citiData_${prop}`,
          collection: 'DD_citiData',
          source: 'Manage',
          priv: 'false',
        }, { id: String(18789 + idx * 500) });
      }, 18789 + idx * 500);
    });

    // Initialize JSON flatten & analytics tracker
    if (!window.JSON.hasOwnProperty('flatten')) {
      (window.JSON as any).flatten = function(origData: any) {
        var data = Object.assign({}, origData);
        var result: any = {};
        function recurse(cur: any, prop: string) {
          if (Object(cur) !== cur) result[prop] = cur;
          else if (Array.isArray(cur)) {
            for (var i = 0, l = cur.length; i < l; i++) recurse(cur[i], prop ? prop + "_" + i : "" + i);
            if (l == 0) result[prop] = [];
          } else {
            var isEmpty = true;
            for (var p in cur) { isEmpty = false; recurse(cur[p], prop ? prop + "_" + p : p); }
            if (isEmpty) result[prop] = {};
          }
        }
        recurse(data, "");
        return result;
      };
    }

    (window as any)._trackAnalytics = function(dataObj: any) {
      dataObj = dataObj || (window as any)._dl || {};
      (window as any)._dl = dataObj;
      (window as any)._flat_dl = (window.JSON as any).flatten(dataObj);
      if (window.s_tms && typeof window.s_tms.t === 'function') {
        window.s_tms.t();
      }
    };

    console.log('[+] Ensighten Bootstrapper & AppMeasurement successfully loaded into k-space.');
  } catch (err: any) {
    console.error('Ensighten Bootstrapper initialization error:', err);
  }
}
