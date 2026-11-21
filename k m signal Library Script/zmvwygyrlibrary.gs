include "zmvygrlibrary.gs"

//#region ZmvWYGYRLibrary ==============================================================	    
class ZmvWYGYRLibrary isclass ZmvYGRLibrary
{
    //#region State ====================================================================	    
    int   m_nUseYfY, m_nUseYY, m_nUseW;
	bool  m_bUseW,  m_bUseArsW;
    bool  m_bUseRY, m_bUseArsRY;
    //#endregion 
    //#region Debug ====================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryWYGYR::"+method+":"+m_signal.GetName()+":"+s);
    }    
    //#endregion
    //#region Manual Lenses State =====================================================
    int  PropIdToLensesState(string id)
    {
        if (id == "nameYfY") return ZmvSignalType.YfY;
        if (id == "nameYY")  return ZmvSignalType.YY;
        if (id == "nameW")   return ZmvSignalType.W;
        return inherited(id);
    }
    //#endregion 
    //#region Properties ===============================================================
	void GetPropertiesInt(Soup db)
	{
 		inherited(db);

		db.SetNamedTag("n-use-yfy", m_nUseYfY);
		db.SetNamedTag("n-use-yy", m_nUseYY);
		db.SetNamedTag("n-use-w", m_nUseW);
   		db.SetNamedTag("use-ars-w",  m_bUseArsW);
   		db.SetNamedTag("use-ars-ry", m_bUseArsRY);
	}

	void SetPropertiesInt(Soup db)
	{		
		m_bUseArsW  = db.GetNamedTagAsBool("use-ars-w",  false);
		m_bUseArsRY = db.GetNamedTagAsBool("use-ars-ry", false);
		
		int useYfY = db.GetNamedTagAsInt("n-use-yfy", m_nUseYfY);
		int useYY  = db.GetNamedTagAsInt("n-use-yy",  m_nUseYY);
		int useW   = db.GetNamedTagAsInt("n-use-w",   m_nUseW);
		if (m_bOpenedProperties and !m_bCancel)
			m_bCancel = m_nUseYfY != useYfY or m_nUseYY != useYY or m_nUseW != useW; 

		m_nUseYfY = useYfY;
		m_nUseYY  = useYY;
		m_nUseW   = useW;
		
 		inherited(db);

        if (!m_bUseRY) m_nUseRY = 0;
 	}

    void RestorePropertiesInEditor()
	{
        if (m_bDebug) Print("RestorePropertiesInEditor","");
		if (m_savedProperties.GetIndexForNamedTag("n-use-yfy"))
			m_nUseYfY = m_savedProperties.GetNamedTagAsInt("n-use-yfy");
		if (m_savedProperties.GetIndexForNamedTag("n-use-yy"))
			m_nUseYY = m_savedProperties.GetNamedTagAsInt("n-use-yy");
		if (m_savedProperties.GetIndexForNamedTag("n-use-w"))
			m_nUseW = m_savedProperties.GetNamedTagAsInt("n-use-w");
		
		inherited();
	}

    public void SetPropagatedPropertiesInEditor(Soup soup, string par, bool all) 
    {
        if (m_bDebug) Print("SetPropagatedPropertiesInEditor","par="+par);

        if (all or par == "useYfY")
		{
            m_savedProperties.SetNamedTag("n-use-yfy", m_nUseYfY);
			m_nUseYfY = soup.GetNamedTagAsInt("n-use-yfy");
		}
        if (all or par == "useYY")
		{
            m_savedProperties.SetNamedTag("n-use-yy", m_nUseYY);
			m_nUseYY = soup.GetNamedTagAsInt("n-use-yy");
		}
        if (all or par == "useW")
		{
            m_savedProperties.SetNamedTag("n-use-w", m_nUseW);
			m_nUseW = soup.GetNamedTagAsInt("n-use-w");
		}
        inherited(soup, par, all);
    }
    //#endregion 		
    //#region Main process =============================================================
    int CalcFreeBlocks() //mute
    {
        if (m_nLensesManualState >= 0)
        {
            if (m_nLensesManualState == ZmvSignalType.YfY) return m_nUseYfY;
            if (m_nLensesManualState == ZmvSignalType.YY)  return m_nUseYY;
            if (m_nLensesManualState == ZmvSignalType.W)   return m_nUseW;
            return inherited();
        }

        int freeBlocks = 0;
        if (m_bSemiAutoCurrent and m_bUseSemiRY) 
        {
            if (!m_bNextVehicle and !m_bEnteredTrainStopped)  freeBlocks = m_nUseRY;
        }
        else 
        {
            freeBlocks = inherited();
        }
		if (m_bDebug) Print("CalcFreeBlocks", "m_bSemiAutoCurrent="+m_bSemiAutoCurrent+",m_bUseSemiRY="+m_bUseSemiRY+",freeBlocks="+freeBlocks);

        return freeBlocks;
    }

	int  FixMaxFreeBlocks(int max)
	{
        int res = inherited(max);
        if (res < m_nUseYfY) res = m_nUseYfY;
        if (res < m_nUseYY)  res = m_nUseYY;
        if (res < m_nUseW)   res = m_nUseW;
        return res;
	}

	public bool IsShuntMode() 
	{ 
		return m_nextMarker and m_nextMarker.IsManeuver();
	}	
    //#endregion
    //#region Editor HTML ==============================================================
    string getUseSignalsTurnContentForEditor(StringTable ST, string allPref)
    {
        return  GetUseSignalPropertyHTML(ST.GetString("signal-use-yfy"), "nameYfY", IsManualLensesStateActive(ZmvSignalType.YfY), m_nUseYfY, "useYfY", allPref) +
                GetUseSignalPropertyHTML(ST.GetString("signal-use-yy"),  "nameYY",  IsManualLensesStateActive(ZmvSignalType.YY),  m_nUseYY, "useYY", allPref); 
    }

    string GetUseSignalWContentForEditor(StringTable ST, string allPref)
    {
        if (!m_bUseW) return "";
        return GetUseSignalPropertyHTML(ST.GetString("signal-use-w"), "nameW", IsManualLensesStateActive(ZmvSignalType.W), m_nUseW, "useW", allPref);        
    }

    string GetUseSignalsContentForEditor(StringTable ST, string allPref)
    {
        string res = "";                
        if (!m_bAutoblockCurrent)
        {
            if (m_bUseW)
            {
                string autoW;
                if (m_bUseArsW) autoW = ST.GetString("signal-mode-on");
                else            autoW = ST.GetString("signal-mode-off");
                res = GetPropertyHTML(ST.GetString("use-auto-w"), autoW, "autoW", allPref);
            }
            if (m_bUseRY)
            {
                string autoRY;
                if (m_bUseArsRY) autoRY = ST.GetString("signal-mode-on");
                else             autoRY = ST.GetString("signal-mode-off");
                res = res + GetPropertyHTML(ST.GetString("use-auto-ry"), autoRY, "autoRY", allPref);
            }
        }
        else  
        {
            res = "";
        }

        return  res +
                GetUseSemiRYContentForEditor(ST, allPref) +
				inherited(ST, allPref) +
                getUseSignalsTurnContentForEditor(ST, allPref) + 
                GetUseSignalWContentForEditor(ST, allPref);
    }

    public string GetPropertyType(string id)
    {
        if (id == "useYfY" or id == "useYY" or id == "useW")
            return "int";
        if (id == "autoW" or id == "autoRY")
            return "link";

        return inherited(id);
    }

 	public void LinkPropertyValue(string id)
	{
        if (id == "autoW")  m_bUseArsW  = !m_bUseArsW;
        if (id == "autoRY") m_bUseArsRY = !m_bUseArsRY;
        else inherited(id);
 	}

    public string GetPropertyValue(string id)
    {
        if (m_bDebug) Print("GetPropertyValue", "id="+id);

        if (id == "useYfY")  return (string)m_nUseYfY;
        if (id == "useYY")   return (string)m_nUseYY;
        if (id == "useW")    return (string)m_nUseW;
        return inherited(id);
    }

    public void SetPropertyValue(string id, int val)
    {
        if (m_bDebug) Print("SetPropertyValue", "id="+id+",val="+val);

        if (id == "useYfY")        m_nUseYfY = val;
        else if (id == "useYY")    m_nUseYY  = val;
        else if (id == "useW")     m_nUseW   = val;
        else                       inherited(id, val);
    }
    //#endregion
    //#region Lenses state =============================================================	
	string GetCurrentStateDisplayValue(StringTable ST)
	{	
        switch (m_nLensesState)
        {
            case ZmvSignalType.W:   return ST.GetString("signal-state-w");
            case ZmvSignalType.YY:  return ST.GetString("signal-state-y") + " + " + ST.GetString("signal-state-y");
            case ZmvSignalType.YfY: return ST.GetString("signal-state-y") + ST.GetString("signal-state-blink") + " + " + ST.GetString("signal-state-y");
            default: break;
        }				
		return inherited(ST);
	}	
	
    int  GetCurrentSpeedLimitByLensesState()
	{
        switch (m_nLensesState)
        {
            case ZmvSignalType.W:
            case ZmvSignalType.YY:
            case ZmvSignalType.YfY: return 40;
            default: break;
        }
        return inherited();
	}

	bool ShouldShowAutoblockLenses(int nLensesState)
	{
		if (m_bDebug) Print("ShouldShowAutoblockLenses", "m_bUseArsW=" + m_bUseArsW+",m_bUseArsRY="+m_bUseArsRY);

		return inherited(nLensesState) or 
               (m_bUseArsW  and nLensesState == ZmvSignalType.W) or
               (m_bUseArsRY and nLensesState == ZmvSignalType.RY);
	}	

    int  GetNewLensesStateByFreeBlocksTurn()
    {
        if (m_bDebug) Print("GetNewLensesStateByFreeBlocksTurn", "m_nFreeBlocks="+m_nFreeBlocks+",m_nUseYfY="+m_nUseYfY+",m_nUseYY="+m_nUseYY+",m_nUseRY="+m_nUseRY);
        if (m_nUseYfY > 0 and m_nFreeBlocks >= m_nUseYfY) return ZmvSignalType.YfY;
        if (m_nUseYY > 0 and m_nFreeBlocks >= m_nUseYY) return ZmvSignalType.YY;
        if (m_nUseRY > 0 and m_nFreeBlocks >= m_nUseRY) return ZmvSignalType.RY;
        return ZmvSignalType.R;
    }

    int  GetNewLensesStateByFreeBlocksShunt()
    {
        if (m_bDebug) Print("GetNewLensesStateByFreeBlocksShunt", "m_nFreeBlocks="+m_nFreeBlocks+",m_nUseW="+m_nUseW);
        if (m_nUseW > 0 and m_nFreeBlocks >= m_nUseW) return ZmvSignalType.W;
        return ZmvSignalType.R;
    }

    int  GetNewLensesStateByFreeBlocks()
    { 
        if (m_bDebug)
        {
            if (m_nextMarker)
                Print("GetNewLensesStateByFreeBlocks2","IsMain="+m_nextMarker.IsMain()+",IsTurn="+m_nextMarker.IsTurn()+",IsManeuver="+m_nextMarker.IsManeuver());
            else 
                Print("GetNewLensesStateByFreeBlocks2","no marker");
        }
        
        if (!m_nextMarker or m_nextMarker.IsMain()) return inherited();
        if (m_nextMarker.IsTurn())     return GetNewLensesStateByFreeBlocksTurn();
        if (m_nextMarker.IsManeuver())
        {
            if (!m_bUseW) m_signal.Exception("Signal:"+m_signal.GetName()+" hasn't W lense but used Shunt mode");
            return GetNewLensesStateByFreeBlocksShunt();
        }
        return ZmvSignalType.R;
    }
	
    int GetSignalStateByLensesState()
    {
        switch (m_nLensesState)
        {
            case ZmvSignalType.W: 
            case ZmvSignalType.YY:              
            case ZmvSignalType.YfY: 
                return m_signal.YELLOW;
            default: break;
        }
        
        return inherited();
    }
    //#endregion
    //#region Init =====================================================================
    void InitLenseTypes(Soup config)
    {        
        inherited(config);
		
		if (m_bDebug) Print("InitLenseTypes","");

        Soup[] effects = getEffectsConfigs(config);        
        m_bUseW = IsLenseInConfig(effects, ZmvLenseType.scW);
        m_bUseRY = !!m_signalTypes[ZmvSignalType.RY];

        ZmvLensesData lenseCur;
        bool bY  = IsLenseInConfig(effects, ZmvLenseType.scY), 
             bYt = IsLenseInConfig(effects, ZmvLenseType.scYt), 
             bYf = IsLenseInConfig(effects, ZmvLenseType.scYf);

        if (bY and bYt)
        {        
            lenseCur = new ZmvLensesData();
            lenseCur.AddLense(ZmvLenseType.scY);
            lenseCur.AddLense(ZmvLenseType.scYt);
            m_signalTypes[ZmvSignalType.YY] = lenseCur;
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.YY, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }

        if (bY and bYf)
        {        
            lenseCur = new ZmvLensesData();
            lenseCur.AddLense(ZmvLenseType.scYt);
            lenseCur.AddLense(ZmvLenseType.scYf);
            m_signalTypes[ZmvSignalType.YfY] = lenseCur;
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.YfY, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }
    }
    	
	public void Init(Asset asset)
    {
        inherited(asset);
        m_nUseW   = 1;
        m_nUseYY  = 2;
        m_nUseYfY = 3;
    }
    //#endregion
};
//#endregion 
//#region ZmvYWYRLibrary ===============================================================
class ZmvYWYRLibrary isclass ZmvWYGYRLibrary
{
    //Debug ============================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryYWYR::"+method+":"+m_signal.GetName()+":"+s);
    }    
    //==================================================================================
    public void Init(Asset asset)
    {
        inherited(asset);
        m_bUseYG = false;
    }
};
//#endregion 
//#region ZmvYGYRLibrary ===============================================================
class ZmvYGYRLibrary isclass ZmvWYGYRLibrary
{
    //Debug ============================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryYGYR::"+method+":"+m_signal.GetName()+":"+s);
    }    
    //==================================================================================
    string GetUseSignalWContentForEditor(StringTable ST, string allPref)
    {
        return "";
    }
    //==================================================================================
    public void Init(Asset asset)
    {
        inherited(asset);
        m_nUseW = 0;
    }
};
//#endregion 
//#region ZmvWYGRLibrary ===============================================================
class ZmvWYGRLibrary isclass ZmvWYGYRLibrary
{
    //Debug ============================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryWYGR::"+method+":"+m_signal.GetName()+":"+s);
    }
    //==================================================================================
    string getUseSignalsTurnContentForEditor(StringTable ST, string allPref)
    {
        return "";
    }
    //==================================================================================
    public void Init(Asset asset)
    {
        inherited(asset);
        m_nUseYY = 0;
    }
};
//#endregion 