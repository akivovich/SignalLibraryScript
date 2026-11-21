include "zmvgrlibrary.gs"

//#region ZmvYGRLibrary ====================================================================
class ZmvYGRLibrary isclass ZmvGRLibrary
{
    int  m_nUseRY, m_nUseY, m_nUseYG;
    bool m_bContainsLenseY;
    bool m_bUseYG;
    
    //#region Print ========================================================================
    public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibraryYGR::"+method+":"+m_signal.GetName()+":"+s);
    }
    //#endregion
    //#region Manual Lenses State =====================================================
    int  PropIdToLensesState(string id)
    {
        if (id == "nameRY") return ZmvSignalType.RY;
        if (id == "nameY")  return ZmvSignalType.Y;
        if (id == "nameYG") return ZmvSignalType.YG;
        return inherited(id);
    }
    //#endregion 
    //#region Properties ===================================================================
	void GetPropertiesInt(Soup db)
	{
 		inherited(db);

		db.SetNamedTag("n-use-ry", m_nUseRY);
		db.SetNamedTag("n-use-y",  m_nUseY);
		db.SetNamedTag("n-use-yg", m_nUseYG);
	}

	void SetPropertiesInt(Soup db)
	{
		int useRY = db.GetNamedTagAsInt("n-use-ry", m_nUseRY);
		int useY  = db.GetNamedTagAsInt("n-use-y",  m_nUseY);
		int useYG = db.GetNamedTagAsInt("n-use-yg", m_nUseYG);


		if (m_bOpenedProperties and !m_bCancel)
			m_bCancel = useRY != m_nUseRY or useY != m_nUseY or useYG != m_nUseYG;

        if (m_bContainsLenseY)
        {
            m_nUseRY = useRY;
            m_nUseY = useY;
            m_nUseYG = useYG;
        }
        else
        {
            m_nUseRY = m_nUseY = m_nUseYG = 0;
        }

        if (m_bDebug) Print("SetProperties", "m_nUseRY="+m_nUseRY+",m_nUseYG="+m_nUseYG);
 		inherited(db);
 	}

    void RestorePropertiesInEditor()
	{
        if (m_bDebug) Print("RestorePropertiesInEditor","");
		
        if (m_bContainsLenseY)
        {
            if (m_savedProperties.GetIndexForNamedTag("n-use-ry"))
                m_nUseRY = m_savedProperties.GetNamedTagAsInt("n-use-ry");
            if (m_savedProperties.GetIndexForNamedTag("n-use-y"))
                m_nUseY = m_savedProperties.GetNamedTagAsInt("n-use-y");
            if (m_savedProperties.GetIndexForNamedTag("n-use-yg"))
                m_nUseYG = m_savedProperties.GetNamedTagAsInt("n-use-yg");
        }

		inherited();
	}

    public void SetPropagatedPropertiesInEditor(Soup soup, string par, bool all)
    {
        if (m_bDebug) Print("SetPropagatedPropertiesInEditor","par="+par);

        if (all or par == "useRY")
		{
            m_savedProperties.SetNamedTag("n-use-ry", m_nUseRY);
            m_nUseRY = soup.GetNamedTagAsInt("n-use-ry");
		}
        if (all or par == "useYG")
		{
            m_savedProperties.SetNamedTag("n-use-yg", m_nUseYG);
            m_nUseYG = soup.GetNamedTagAsInt("n-use-yg");
		}
        if (all or par == "useY")
		{
            m_savedProperties.SetNamedTag("n-use-y", m_nUseY);
            m_nUseY = soup.GetNamedTagAsInt("n-use-y");
		}
        inherited(soup, par, all);
    }

	string GetCurrentStateDisplayValue(StringTable ST)
	{								
		if (m_nLensesState == ZmvSignalType.Y)
		{
			return ST.GetString("signal-state-y");
		}
								
		if (m_nLensesState == ZmvSignalType.RY)
		{
			return ST.GetString("signal-state-r") + " + " + ST.GetString("signal-state-y");
		}
				
		if (m_nLensesState == ZmvSignalType.YG)
		{
			return ST.GetString("signal-state-y") + " + " + ST.GetString("signal-state-g");
		}
				
		return inherited(ST);
	}

    string GetUseSignalsContentForEditor(StringTable ST, string allPref)
    {    
        string res;

        if (m_bContainsLenseY)
        {
            res = GetUseSignalPropertyHTML(ST.GetString("signal-use-ry"), "nameRY", IsManualLensesStateActive(ZmvSignalType.RY), m_nUseRY, "useRY", allPref) +
                  GetUseSignalPropertyHTML(ST.GetString("signal-use-y"),  "nameY",  IsManualLensesStateActive(ZmvSignalType.Y),  m_nUseY,  "useY",  allPref);

            if (m_bUseYG)
                res = res + GetUseSignalPropertyHTML(ST.GetString("signal-use-yg"), "nameYG", IsManualLensesStateActive(ZmvSignalType.YG),  m_nUseYG,  "useYG",  allPref);
        }
        else
        {
            res = "";
        }
                    
        return res + inherited(ST, allPref);
    }

    public string GetPropertyValue(string id)
    {
        if (id == "useRY")  return (string)m_nUseRY;
        if (id == "useY")   return (string)m_nUseY;
        if (id == "useYG")  return (string)m_nUseYG;
        return inherited(id);
    }

    public void SetPropertyValue(string id, int val)
    {
        if (m_bDebug) Print("SetPropertyValue", "id="+id+", val="+val);

        if (id == "useRY")         m_nUseRY = val;
        else if (id == "useY")     m_nUseY  = val;
        else if (id == "useYG")    m_nUseYG = val;
        else                       inherited(id, val);
    }
    //#endregion
    //#region Main process =================================================================
    int  CalcFreeBlocks() //mute
    {
        if (m_nLensesManualState == ZmvSignalType.RY) return m_nUseRY;
        if (m_nLensesManualState == ZmvSignalType.Y)  return m_nUseY;
        if (m_nLensesManualState == ZmvSignalType.YG) return m_nUseYG;
        return inherited();
    }

	int  FixMaxFreeBlocks(int max)
	{
        int res = inherited(max);
        if (res < m_nUseYG) res = m_nUseYG;
        if (res < m_nUseY)  res = m_nUseY;
        if (res < m_nUseRY) res = m_nUseRY;
        return res;
	}
    //#endregion    
    //#region Lenses State =================================================================	
	int  GetCurrentSpeedLimitByLensesState()
	{
        switch (m_nLensesState)
        {
            case ZmvSignalType.RY: return 0;
            case ZmvSignalType.Y:  return 40;
            case ZmvSignalType.YG: return 60;
            default: break;
        }
        return inherited();
	}
	
    int  GetNewLensesStateByFreeBlocks()
    { 
if (m_bDebug) Print("GetNewLensesStateByFreeBlocks","m_nFreeBlocks="+m_nFreeBlocks+",m_nUseGG="+m_nUseGG+",m_nUseYG="+m_nUseYG+",m_nUseY="+m_nUseY+",m_nUseRY="+m_nUseRY);
        if (m_nUseGG > 0 and m_nFreeBlocks >= m_nUseGG) return ZmvSignalType.G;
        if (m_nUseYG > 0 and m_nFreeBlocks >= m_nUseYG) return ZmvSignalType.YG;
        if (m_nUseY  > 0 and m_nFreeBlocks >= m_nUseY)  return ZmvSignalType.Y;
        if (m_nUseRY > 0 and m_nFreeBlocks >= m_nUseRY) return ZmvSignalType.RY;
        return ZmvSignalType.R;
    }
    
    int  GetSignalStateByLensesState()
    {
        int state;
        switch (m_nLensesState)
        {
            case ZmvSignalType.RY: 
            case ZmvSignalType.Y:              
                state = m_signal.YELLOW;
                break;
            case ZmvSignalType.YG: 
                state = m_signal.GREEN;
                break;
            default: 
                state = inherited();
                break;
        }
        if (m_bDebug) Print("GetSignalStateByLensesState_YGR", "m_nLensesState="+m_nLensesState+",state="+state);
        return state;
    }
    //#endregion
    //#region Main process =====================================================================
	public bool IsShuntMode() 
	{ 
		return false;
	}

	int  GetCheckerInterval()
	{
		int interval = inherited();
        if (interval > 0 and !m_enteredTrain and !m_bAutoblockCurrent and m_nAlsCode == ZmvAls.ALS_0)
        {
            interval = m_nWaitSecRedProp;
        }
if (m_bDebug) Print("GetCheckerInterval", "interval="+interval);
		return interval;
	}
    //#endregion
    //#region Init =============================================================================
    void InitLenseTypes(Soup config)
    {        
        inherited(config);
		if (m_bDebug) Print("InitLenseTypes","");

        Soup[] effects = getEffectsConfigs(config);
		Soup options = config.GetNamedSoup("extensions");
        
        ZmvLensesData lenseCur;
        bool bR  = IsLenseInConfig(effects, ZmvLenseType.scR), 
             bY  = IsLenseInConfig(effects, ZmvLenseType.scY), 
             bYd = IsLenseInConfig(effects, ZmvLenseType.scYd), 
             bG  = IsLenseInConfig(effects, ZmvLenseType.scG),
             bYt = IsLenseInConfig(effects, ZmvLenseType.scYt), 
             bYf = IsLenseInConfig(effects, ZmvLenseType.scYf), 
			 ryt = options.GetNamedTagAsBool("ryt", false),
			 ygt = options.GetNamedTagAsBool("ygt", false),
			 ryd = options.GetNamedTagAsBool("ryd", false),
			 ygd = options.GetNamedTagAsBool("ygd", false);

        //if (bYt) m_allLenses.AddLense(ZmvLenseType.scYt);
        //if (bYf) m_allLenses.AddLense(ZmvLenseType.scYf);
        //if (bYd)
        //{
        //    m_allLenses.AddLense(ZmvLenseType.scYd);
        //}
        //else 
        if (!bYd)
        {
            m_nUseYG = 0;
            m_nUseGG = 3;
        }
		
		if (bR and bY)
        {        
            lenseCur = new ZmvLensesData();
            lenseCur.AddLense(ZmvLenseType.scR);
            if (ryd and bYd)	  lenseCur.AddLense(ZmvLenseType.scYd); 
			else if (ryt and bYt) lenseCur.AddLense(ZmvLenseType.scYt);
			else 			 	  lenseCur.AddLense(ZmvLenseType.scY);
            //m_signalTypes[ZmvSignalType.RY] = lenseCur;
            AddSignalType(ZmvSignalType.RY, lenseCur);
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.RY, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }

        if (bY)
        {        
            lenseCur = new ZmvLensesData();
			lenseCur.AddLense(ZmvLenseType.scY);
            //m_signalTypes[ZmvSignalType.Y] = lenseCur;            
            //m_allLenses.AddLense(ZmvLenseType.scY);
            AddSignalType(ZmvSignalType.Y, lenseCur);
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.Y, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }

        if (bG and bY)
        {        
            lenseCur = new ZmvLensesData();            
            if (ygd and bYd) 	  lenseCur.AddLense(ZmvLenseType.scYd);
            else if (ygt and bYt) lenseCur.AddLense(ZmvLenseType.scYt);
			else 			 	  lenseCur.AddLense(ZmvLenseType.scY);
			lenseCur.AddLense(ZmvLenseType.scG);
            //m_signalTypes[ZmvSignalType.YG] = lenseCur;
            AddSignalType(ZmvSignalType.YG, lenseCur);
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.YG, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }
        m_bContainsLenseY = bY;		
    }

    void Init(Asset asset)
    {
        inherited(asset);
        m_bUseYG = true;
        m_nUseRY = 1;
        m_nUseY  = 2;
        m_nUseYG = 3;
    }
    //#endregion

};
//#endregion
