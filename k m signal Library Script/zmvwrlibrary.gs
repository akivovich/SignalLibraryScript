include "zmvcommonlibrary.gs"

//#region ZmvBaseWRLibrary ==========================================================================
class ZmvBaseWRLibrary isclass ZmvBaseLibrary
{
	//#region State =============================================================================
    bool m_bDepo;
	//#endregion
	//#region  Debug ============================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvBaseWRLibrary::"+method+":"+m_signal.GetName()+":"+s);
    }    
	//#endregion
	//#region  Properties =======================================================================
    bool ShouldAdjustFrValue()
	{
		return m_bContainsLenseB;
	}

    void RestorePropertiesInEditor()
	{
		inherited();
        if (!m_bContainsLenseB)
            m_bAutoblockProp = m_bAutoblockCurrent = true;
	}

    public void SetPropagatedPropertiesInEditor(Soup soup, string par, bool all) 
    {
        if (m_bDebug) Print("SetPropagatedPropertiesInEditor","par="+par);
        inherited(soup, par, all);
		if (all or par == "autoblock")
		{
			if (m_bContainsLenseB)
            {
                m_savedProperties.SetNamedTag("autoblock", m_bAutoblockProp); 
			    m_bAutoblockProp = m_bAutoblockCurrent = soup.GetNamedTagAsBool("autoblock");
            }
            else
            {
                m_bAutoblockProp = m_bAutoblockCurrent = true;
            }
		}
		if (all or par == "useCodes")
		{
			m_bUseFrequenciesProp = m_bUseFrequenciesProp and !m_bDepo;
		}
		if (m_bUseFrequenciesProp)
		{
			if (all or par == "fr40")
			{
				m_savedProperties.SetNamedTag("Fr40", m_nFr40); 
				m_nFr40 = soup.GetNamedTagAsInt("Fr40");
			}
			if (all or par == "fr60")
			{
				m_nFr60 = 0;
				m_savedProperties.SetNamedTag("Fr60", m_nFr60); 
			}
			if (all or par == "fr70")
			{
				m_nFr70 = 0;
				m_savedProperties.SetNamedTag("Fr70", m_nFr70); 
			}
			if (all or par == "fr80")
			{
				m_nFr80 = 0;
				m_savedProperties.SetNamedTag("Fr80", m_nFr80);
			}
		}
    }

    void SetPropertiesInt(Soup db)
    {
        inherited(db);
		
        m_nFr60 = m_nFr70 = m_nFr80 = 0;
        if (!m_bContainsLenseB)
        {
            m_bAutoblockProp = m_bAutoblockCurrent = true;
        }
        		
        m_bUseFrequenciesProp = m_bUseFrequenciesProp and !m_bDepo;
        if (m_bDebug) Print("SetPropertiesInt", "m_bAutoblockProp="+m_bAutoblockProp+",m_bUseFrequenciesProp="+m_bUseFrequenciesProp);
    }

	//#endregion
	//#region Editor HTML =======================================================================
    string GetAlsCodesContentInt(StringTable ST)
    {
		return GetPropertyHTML("40", (string)m_nFr40, "Fr40", "fr40");
    }

    string GetAlsCodesContent(StringTable ST) 
	{
        if (!m_bContainsLenseB)
            m_bAutoblockProp = m_bAutoblockCurrent = true;
        if (m_bDebug) Print("GetAlsCodesContent", "m_bDepo="+m_bDepo);
		if (m_bDepo) return "";
        return inherited(ST);
	}
    
	string GetModeContentForEditor(StringTable ST)
    {
        string repeater = getModeString(ST, m_bRepeater),
               title = ST.GetString("signal-modes-title"),
               res = GetPropertyTitleHTML(title) +
                     GetPropertyHTML(ST.GetString("signal-repeater"), repeater, "repeater", "title");

        if (!m_bRepeater)
        {
            string modeSemiauto = getModeString(ST, m_bSemiAutoProp);
            res = res + GetPropertyHTML(ST.GetString("signal-semiautomath"), modeSemiauto, "semiautomat", "");
            if (m_bContainsLenseB)
            {
			    string modeAutoblock = getModeString(ST, m_bAutoblockProp);
			    res = res + GetPropertyHTML(ST.GetString("signal-autoblock"), modeAutoblock, "autoblock", title);
            }
        }

        return res;
    }

    public string GetPropertyName(string id)
    {
        if (m_bDebug) Print("GetPropertyName","id="+id);
		if (id[0,3] == "use")
			return m_asset.GetStringTable().GetString2("param-enter-num", 0, MAX_FREE_BLOCKS);
		return inherited(id);
	}
	//#endregion
    //#region Main process ======================================================================
	public bool IsShuntMode() 
	{ 
		return true;
	}
	//#endregion
	//#region Lenses state ======================================================================	
	int  GetCurrentSpeedLimitByLensesState()
	{
		if (m_nLensesState != ZmvSignalType.R and !m_bPS)
        {
            if (m_bDepo) return 20;
            return 40;
        }
        
        return inherited();
	}
	
	bool ShouldShowAutoblockLenses(int nLensesState)
	{
        if (m_bContainsLenseB) return inherited(nLensesState);
		return true;
	}

    int  GetSignalStateByLensesState()
    {
        if (m_nLensesState != ZmvSignalType.R and m_nLensesState != ZmvSignalType.RY and !m_bPS)
		{
            if (m_bDebug) Print("GetSignalStateByLensesState","YELLOW");
			return m_signal.YELLOW;
		}
        
        return inherited();
    }
	//#endregion
	//#region Init ==============================================================================
	public void Init(ZmvSignalInterface signal, Soup config)
    {
        inherited(signal, config);
        if (m_bDebug) Print("Init::ZmvBaseWRLibrary", "m_bCanUseSemiRY="+m_bCanUseSemiRY);
		Soup options = config.GetNamedSoup("extensions");
		m_bDepo = options.GetNamedTagAsBool("depo", false);
   		m_bUseFrequenciesProp = !m_bDepo;
        if (m_bDebug) Print("Init", "depo="+m_bDepo+",m_bUseFrequenciesProp="+m_bUseFrequenciesProp);
        m_nCurFr60 = m_nCurFr70 = m_nCurFr80 = 0;
        m_nFr40 = 1;
    } 
	//#endregion
};
//#endregion
//#region ZmvWRLibrary ==========================================================================
class ZmvWRLibrary isclass ZmvBaseWRLibrary
{
	//#region State =============================================================================
    int  m_nUseW = 1;
	//#endregion
	//#region  Debug ============================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryWR::"+method+":"+m_signal.GetName()+":"+s);
    }    
	//#endregion
    //#region Manual Lenses State =====================================================    
    int  PropIdToLensesState(string id)
    {
        if (id == "nameRY") return ZmvSignalType.RY;
        if (id == "nameW")  return ZmvSignalType.W;
        return inherited(id);
    }
    //#endregion 
	//#region  Properties =======================================================================
    void RestorePropertiesInEditor()
	{
		if (m_savedProperties.GetIndexForNamedTag("n-use-w"))
			m_nUseW = m_savedProperties.GetNamedTagAsInt("n-use-w");
		inherited();
	}

    public void SetPropagatedPropertiesInEditor(Soup soup, string par, bool all) 
    {
        if (m_bDebug) Print("SetPropagatedPropertiesInEditor","par="+par);
        if (all or par == "useW")
		{
            m_savedProperties.SetNamedTag("n-use-w", m_nUseW);
            m_nUseW = soup.GetNamedTagAsInt("n-use-w");
		}
        inherited(soup, par, all);
    }
	//#endregion
	//#region Editor HTML =======================================================================    
    string GetCurrentStateDisplayValue(StringTable ST)
	{
		if (m_nLensesState == ZmvSignalType.W) return ST.GetString("signal-state-w");
		return inherited(ST);
	}	

    string GetUseSignalsContentForEditor(StringTable ST, string allPref)
    {
        string contentUseRY = "", 
               contentUseSemiRY = "";
        
        if (m_bCanUseSemiRY)
        {
            contentUseSemiRY = GetUseSemiRYContentForEditor(ST, allPref);
            contentUseRY = GetUseSignalPropertyHTML(ST.GetString("signal-use-ry"), "nameRY", IsManualLensesStateActive(ZmvSignalType.RY), null, null, "");
        }
            
        return  contentUseSemiRY +
                inherited(ST, allPref) +
                GetUseSignalPropertyHTML(ST.GetString("signal-use-w"), "nameW", IsManualLensesStateActive(ZmvSignalType.W), m_nUseW, "useW", allPref) +
                contentUseRY;
    }

    public string GetPropertyType(string id)
    {
        if (id == "useW") return "int";
        return inherited(id);
    }

    public string GetPropertyValue(string id)
    {
        if (m_bDebug) Print("GetPropertyValue", "id="+id);
        if (id == "useW")    return (string)m_nUseW;
        return inherited(id);
    }

    public void SetPropertyValue(string id, int val)
    {
        if (m_bDebug) Print("SetPropertyValue", "id="+id+",val="+val);
        if (id == "useW")  m_nUseW = val;
        else               inherited(id, val);
    }
	//#endregion
    //#region Main process ======================================================================
    int  CalcFreeBlocks() //mute
    {
        if (m_nLensesManualState == ZmvSignalType.W) return m_nUseW;
        int freeBlocks = 0;
        if (m_bSemiAutoCurrent and m_bUseSemiRY) 
        {
            if (!m_bNextVehicle and !m_bEnteredTrainStopped) freeBlocks = 1;
        }
        else 
        {
            freeBlocks = inherited();
        }
		if (m_bDebug) Print("CalcFreeBlocks", "m_bNextVehicle="+m_bNextVehicle+"m_bEnteredTrainStopped="+m_bEnteredTrainStopped+",m_bSemiAutoCurrent="+m_bSemiAutoCurrent+",m_bUseSemiRY="+m_bUseSemiRY+",freeBlocks="+freeBlocks);

        return freeBlocks;
    }
	
    int  FixMaxFreeBlocks(int max)
	{
        int res = inherited(max);
        if (res < m_nUseW) res = m_nUseW;
        return res;
	}
	//#endregion
	//#region Lenses state ======================================================================	
    int  GetNewLensesStateByFreeBlocks()
    {
        if (m_nUseW > 0 and m_nFreeBlocks >= m_nUseW) return ZmvSignalType.W;
        return ZmvSignalType.R;
    }
	//#endregion
	//#region Init ==============================================================================
    void InitLenseTypes(Soup config)
    {        
        inherited(config);
		if (m_bDebug) Print("InitLenseTypes","");

        Soup[] effects = getEffectsConfigs(config);        
        bool bY = IsLenseInConfig(effects, ZmvLenseType.scY);
        if (bY)
        {        
            ZmvLensesData lenseCur = new ZmvLensesData();
            lenseCur.AddLense(ZmvLenseType.scR);
            lenseCur.AddLense(ZmvLenseType.scY);
            //m_signalTypes[ZmvSignalType.RY] = lenseCur;
            //m_allLenses.AddLense(ZmvLenseType.scY);
            AddSignalType(ZmvSignalType.RY, lenseCur);
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.RY, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }
    }

	public void Init(ZmvSignalInterface signal, Soup config)
    {
        inherited(signal, config);
        if (m_bDebug) Print("Init::ZmvWRLibrary", "m_bCanUseSemiRY="+m_bCanUseSemiRY);
        m_nUseW = 1;
//Interface.Print("Init:depo="+m_bDepo);
    } 
	//#endregion
};
//#endregion
//#region ZmvYRLibrary ==========================================================================
class ZmvYRLibrary isclass ZmvBaseWRLibrary
{
    int  m_nUseYf = 1;
	//#region Debug ==============================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryYR::"+method+":"+m_signal.GetName()+":"+s);
    }    
	//#endregion
    //#region Manual Lenses State =====================================================
    int  PropIdToLensesState(string id)
    {
        if (id == "nameYf") return ZmvSignalType.Yf;
        return inherited(id);
    }
    //#endregion 
    //#region Main process =============================================================
    int  CalcFreeBlocks() //mute
    {
        if (m_nLensesManualState == ZmvSignalType.Yf) return m_nUseYf; 
        return inherited();
    }

	int  FixMaxFreeBlocks(int max)
	{
        int res = inherited(max);
        if (res < m_nUseYf) res = m_nUseYf;
        return res;
	}
	//#endregion
	//#region  Properties =======================================================================
    void RestorePropertiesInEditor()
	{
		if (m_savedProperties.GetIndexForNamedTag("n-use-yf"))
			m_nUseYf = m_savedProperties.GetNamedTagAsInt("n-use-yf");
		inherited();
	}

    public void SetPropagatedPropertiesInEditor(Soup soup, string par, bool all)
    {
        if (m_bDebug) Print("SetPropagatedPropertiesInEditor","par="+par);
        if (all or par == "useYf")
		{
            m_savedProperties.SetNamedTag("n-use-yf", m_nUseYf);
            m_nUseYf = soup.GetNamedTagAsInt("n-use-yf");
		}
        inherited(soup, par, all);
    }    
	//#endregion
	//#region Editor HTML =======================================================================
    string GetUseSignalsContentForEditor(StringTable ST, string allPref)
    {
        return  inherited(ST, allPref) +
                GetUseSignalPropertyHTML(ST.GetString("signal-use-yf"), "nameYf", IsManualLensesStateActive(ZmvSignalType.Yf), m_nUseYf, "useYf", allPref);
    }

    public string GetPropertyType(string id)
    {
        if (id == "useYf") return "int";
        return inherited(id);
    }

    public string GetPropertyValue(string id)
    {
        if (m_bDebug) Print("GetPropertyValue", "id="+id);
        if (id == "useYf")    return (string)m_nUseYf;
        return inherited(id);
    }

    public void SetPropertyValue(string id, int val)
    {
        if (m_bDebug) Print("SetPropertyValue", "id="+id+",val="+val);
        if (id == "useYf")  m_nUseYf = val;
        else                inherited(id, val);
    }
	//#endregion
	//#region Lenses state========================================================================    
	string GetCurrentStateDisplayValue(StringTable ST)
	{
		if (m_nLensesState == ZmvSignalType.Yf)
		{
			return ST.GetString("signal-state-y") + ST.GetString("signal-state-blink");
		}				
		return inherited(ST);
	}	
	
    int  GetSignalStateByLensesState()
    {
        if (m_nLensesState ==  ZmvSignalType.Yf) return m_signal.YELLOW;        
        return inherited();
    }
	
    int  GetNewLensesStateByFreeBlocks()
    {
        if (m_nUseYf > 0 and m_nFreeBlocks >= m_nUseYf) return ZmvSignalType.Yf;
        return inherited();
    }
	//#endregion
	//#region Init ==============================================================================
    void InitLenseTypes(Soup config)
    {        
        inherited(config);
		if (m_bDebug) Print("InitLenseTypes","");

        Soup[] effects = getEffectsConfigs(config);        
        bool bYf = IsLenseInConfig(effects, ZmvLenseType.scYf);
        if (bYf)
        {        
            ZmvLensesData lenseCur = new ZmvLensesData();
            lenseCur.AddLense(ZmvLenseType.scYf);
            //m_signalTypes[ZmvSignalType.Yf] = lenseCur;
            //m_allLenses.AddLense(ZmvLenseType.scYf);
            AddSignalType(ZmvSignalType.Yf, lenseCur);
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.Yf, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }
    }

	public void Init(ZmvSignalInterface signal, Soup config)
    {
        inherited(signal, config);
        m_nUseYf = 1;
//Interface.Print("Init:depo="+m_bDepo);
    } 
	//#endregion
};
//#endregion
//#region ZmvWRWLibrary =========================================================================
class ZmvWRWLibrary isclass ZmvWRLibrary
{
	//#region State ==============================================================================
    bool m_bMain; //is Main Path type
    int  m_nUseWW = 1;
	//#endregion
	//#region Debug ==============================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryWRW::"+method+":"+m_signal.GetName()+":"+s);
    }    
	//#endregion
    //#region Manual Lenses State =====================================================
    int  PropIdToLensesState(string id)
    {
        if (id == "nameWW") return ZmvSignalType.WW;
        return inherited(id);
    }
    //#endregion 
    //#region Main process =============================================================
    int  CalcFreeBlocks() //mute
    {
        if (m_nLensesManualState == ZmvSignalType.WW) return m_nUseWW;
        return inherited();
    }

	int  FixMaxFreeBlocks(int max)
	{
        int res = inherited(max);
        if (res < m_nUseWW) res = m_nUseWW;
        return res;
	}
	//#endregion
	//#region  Properties =======================================================================
    void RestorePropertiesInEditor()
	{
		if (m_savedProperties.GetIndexForNamedTag("n-use-ww"))
			m_nUseWW = m_savedProperties.GetNamedTagAsInt("n-use-ww");
		inherited();
	}

    public void SetPropagatedPropertiesInEditor(Soup soup, string par, bool all) 
    {
        if (m_bDebug) Print("SetPropagatedPropertiesInEditor","par="+par);
        if (all or par == "useWW")
		{
            m_savedProperties.SetNamedTag("n-use-ww", m_nUseWW);
            m_nUseWW = soup.GetNamedTagAsInt("n-use-ww");
		}
        inherited(soup, par, all);
    }    
	//#endregion
	//#region Editor HTML =======================================================================
    string GetUseSignalsContentForEditor(StringTable ST, string allPref)
    {
        return  inherited(ST, allPref) +
                GetUseSignalPropertyHTML(ST.GetString("signal-use-ww"), "nameWW", IsManualLensesStateActive(ZmvSignalType.WW), m_nUseWW, "useWW", allPref);
    }

    public string GetPropertyType(string id)
    {
        if (id == "useWW") return "int";
        return inherited(id);
    }

    public string GetPropertyValue(string id)
    {
        if (m_bDebug) Print("GetPropertyValue", "id="+id);
        if (id == "useWW")    return (string)m_nUseWW;
        return inherited(id);
    }

    public void SetPropertyValue(string id, int val)
    {
        if (m_bDebug) Print("SetPropertyValue", "id="+id+",val="+val);
        if (id == "useWW")  m_nUseWW = val;
        else                inherited(id, val);
    }
	//#endregion
	//#region Lenses state========================================================================    
	string GetCurrentStateDisplayValue(StringTable ST)
	{
		if (m_nLensesState == ZmvSignalType.WW)
		{
			return ST.GetString("signal-state-w") + " + " + ST.GetString("signal-state-w");
		}				
		return inherited(ST);
	}	
	
    int  GetSignalStateByLensesState()
    {
        if (m_nLensesState ==  ZmvSignalType.WW) return m_signal.YELLOW;        
        return inherited();
    }
	
    int  GetNewLensesStateByFreeBlocks()
    {
        if (m_bMain and m_nUseWW > 0 and m_nFreeBlocks >= m_nUseWW) return ZmvSignalType.WW;
        if (m_nUseW and m_nFreeBlocks >= m_nUseW) return ZmvSignalType.W;
        return ZmvSignalType.R;
    }
	//#endregion
	//#region Init ==============================================================================
    void InitLenseTypes(Soup config)
    {        
        inherited(config);
		if (m_bDebug) Print("InitLenseTypes","");

        Soup[] effects = getEffectsConfigs(config);
        
        bool bW  = IsLenseInConfig(effects, ZmvLenseType.scW), 
             bWW = IsLenseInConfig(effects, ZmvLenseType.scWW);

        if (bW and bWW)
        {        
            ZmvLensesData lenseCur = new ZmvLensesData();
            lenseCur.AddLense(ZmvLenseType.scW);
            lenseCur.AddLense(ZmvLenseType.scWW);
            //m_signalTypes[ZmvSignalType.WW] = lenseCur;
            //m_allLenses.AddLense(ZmvLenseType.scWW);
            AddSignalType(ZmvSignalType.WW, lenseCur);
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.WW, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }
    }
	//#endregion
};
//#endregion
