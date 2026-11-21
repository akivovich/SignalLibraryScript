include "zmvextensioninterface.gs"

class ZmvExtensionUseFrqs isclass ZmvExtensionInterface
{
	//#region Fields =================================================================================================
    bool m_bUseFrequenciesProp;  //use ARS codes from properties
    bool m_bUseFrequenciesCur; 	 //use ARS codes current
	bool m_bUseOnlyFr40 = false; //use only Fr40 Frequency
	int  m_nFr40=2, m_nFr60=3, m_nFr70=4, m_nFr80=5; 	 //free blocks for ALS frequencies from Settings
	int  m_nCurFr40, m_nCurFr60, m_nCurFr70, m_nCurFr80; //free blocks for ALS frequencies current values 
	//#endregion Fields
	//#region Print ==================================================================================================
	string GetDebugPref() { return "ExtUseFrqs::"; }
	//#endregion Print
	//#region API ====================================================================================================
	public void Init(bool onlyFr40)
	{
		m_bUseOnlyFr40 = onlyFr40;
	}

	public int GetAlsCodeByFreeBlocks(bool isMainRoute)
	{
		if (!m_bUseFrequenciesCur) return ZmvAls.ALS_OC;
		int freeBlocks = m_interace.GetFreeBlocksCount();
		bool useMain = !m_bUseOnlyFr40 and isMainRoute;
		if (m_bDebug) Print("getAlsCodeByFreeBlocks", "isMainRoute="+isMainRoute+",useMain="+useMain+",freeBlocks="+freeBlocks+",m_nCurFr80="+m_nCurFr80+",m_nCurFr70="+m_nCurFr70+",m_nCurFr60="+m_nCurFr60+",m_nCurFr40="+m_nCurFr40);		
		if (useMain and m_nCurFr80 > 0 and freeBlocks >= m_nCurFr80) return ZmvAls.ALS_80;
		if (useMain and m_nCurFr70 > 0 and freeBlocks >= m_nCurFr70) return ZmvAls.ALS_70;
		if (useMain and m_nCurFr60 > 0 and freeBlocks >= m_nCurFr60) return ZmvAls.ALS_60;
		if (m_nCurFr40 > 0 and freeBlocks >= m_nCurFr40) return ZmvAls.ALS_40;
		return ZmvAls.ALS_0;
	}

	public void SetCurrentAlsFreeBlocks()
	{
		if (!m_bUseFrequenciesProp) return;
		int max = 0;
		ZmvMarker marker = m_interace.GetPathMarker();
		if (m_bDebug) Print("SetCurrentAlsFreeBlocks1", "m_bUseFrequenciesCur="+m_bUseFrequenciesCur+",marker="+!!marker+",m_nFr40="+m_nFr40+",m_nFr60="+m_nFr60+",m_nFr70="+m_nFr70+",m_nFr80="+m_nFr80);

		if (marker)
		{
			if (m_bDebug) Print("SetCurrentAlsFreeBlocks2", "marker="+marker.GetName());
			m_bUseFrequenciesCur = marker.UseArsFrequencies();
		}
		else
		{
			m_bUseFrequenciesCur = m_bUseFrequenciesProp;
		}

		if (m_bUseFrequenciesCur)
		{
			if (m_interace.PropagateAutoblockIfNeed())
				m_interace.SetAutoblock(false);

			if (marker)
			{
				m_nCurFr40 = marker.GetAlsFreeBlocks(ZmvAls.ALS_40);
				m_nCurFr60 = marker.GetAlsFreeBlocks(ZmvAls.ALS_60);
				m_nCurFr70 = marker.GetAlsFreeBlocks(ZmvAls.ALS_70);
				m_nCurFr80 = marker.GetAlsFreeBlocks(ZmvAls.ALS_80);
			}
			else
			{
				m_nCurFr40 = m_nFr40;
				m_nCurFr60 = m_nFr60;
				m_nCurFr70 = m_nFr70;
				m_nCurFr80 = m_nFr80;
			}
			if (m_bUseOnlyFr40)
			{
				max = m_nCurFr40;
			}
			else
			{
				max = m_nCurFr80;
				if (max < m_nCurFr70) max = m_nCurFr70;
				if (max < m_nCurFr60) max = m_nCurFr60;
				if (max < m_nCurFr40) max = m_nCurFr40;
			}
		}
		else
		{
			m_interace.SetAutoblock(true);
			m_nCurFr40 = m_nCurFr60 = m_nCurFr70 = m_nCurFr80 = 0;
		}

		m_interace.SetMaxFreeBlocks(max);

		if (m_bDebug) Print("SetCurrentAlsFreeBlocks3", "m_bUseFrequenciesCur="+m_bUseFrequenciesCur+",m_nCurFr40="+m_nCurFr40+",m_nCurFr60="+m_nCurFr60+",m_nCurFr70="+m_nCurFr70+",m_nCurFr80="+m_nCurFr80);
	}
	//#endregion API
	//#region Editor =================================================================================================
    string getAlsCodesContentInt(StringTable ST)
    {
		if (m_bUseOnlyFr40)
			return 	m_interace.GetPropertyHTML("40", (string)m_nFr40, "Fr40", "fr40");

		return 	m_interace.GetPropertyHTML("40", (string)m_nFr40, "Fr40", "fr40") +
				m_interace.GetPropertyHTML("60", (string)m_nFr60, "Fr60", "fr60") +
				m_interace.GetPropertyHTML("70", (string)m_nFr70, "Fr70", "fr70") +
				m_interace.GetPropertyHTML("80", (string)m_nFr80, "Fr80", "fr80");				  
    }

    string GetContentForEditor(StringTable ST)
    {
		bool autoBlockCur = m_interace.GetAutoblockCur();
		if (m_bDebug) Print("GetContentForEditor", "autoBlockCur="+autoBlockCur+",m_bUseFrequenciesProp"+m_bUseFrequenciesProp);
        string useCodes;
		if (m_bUseFrequenciesProp) 
			useCodes = ST.GetString("signal-mode-on");
        else
			useCodes = ST.GetString("signal-mode-off");

		string res = m_interace.GetPropertyTitleHTML(ST.GetString("als-fr-title"));
		if (autoBlockCur)
		{
			res = res + m_interace.GetPropertyHTML(ST.GetString("als-fr-use"), useCodes, "UseCodes", "useCodes");
		}
		if (m_bUseFrequenciesProp)
		{
			res = res + getAlsCodesContentInt(ST);
		}
        return res;
    }

	public string GetPropertyType(string id)
    {
        if (m_bDebug) Print("GetPropertyType","id="+id);
		if (id[0,2] == "Fr") return "int,0,"+ m_interace.MAX_FREE_BLOCKS + ",1";
		return "";
	}

    public string GetPropertyName(StringTable ST, string id)
    {
        if (m_bDebug) Print("GetPropertyName","id="+id);
		if (id[0,2] == "Fr")
			return ST.GetString2("param-enter-num", 0, m_interace.MAX_FREE_BLOCKS);
		return "";
	}
	
	public string GetPropertyValue(string id)
	{
		if (id == "Fr40") return (string)m_nFr40;
		if (id == "Fr60") return (string)m_nFr60;
		if (id == "Fr70") return (string)m_nFr70;
		if (id == "Fr80") return (string)m_nFr80;		
		return "";
	}

 	public bool LinkPropertyValue(string id)
	{
		if (id == "UseCodes")
		{
			m_bUseFrequenciesProp = !m_bUseFrequenciesProp;
			if (!m_bUseFrequenciesProp)
				m_interace.SetAutoblockProp(true);
		}
		else
		{
			return false;
		} 

        if (m_bDebug) Print("LinkPropertyValue","id="+id);

		return true;
 	}

	public bool SetPropertyValue(string id, int val)
	{
        if (m_bDebug) Print("SetPropertyValue(int)","id="+id+", val="+val);
		if (id == "Fr40")  m_nFr40 = val;
		else if (id == "Fr60")  m_nFr60 = val;
		else if (id == "Fr70")  m_nFr70 = val;
		else if (id == "Fr80")  m_nFr80 = val;
		else return false;

		if (m_nFr40 > 0 and m_nFr60 > 0 and m_nFr40 >= m_nFr60) m_nFr60 = m_nFr40 + 1;
		if (m_nFr60 > 0 and m_nFr70 > 0 and m_nFr60 >= m_nFr70) m_nFr70 = m_nFr60 + 1;
		if (m_nFr70 > 0 and m_nFr80 > 0 and m_nFr70 >= m_nFr80) m_nFr80 = m_nFr70 + 1;

		return true;
 	}
	//#endregion Editor
	//#region Properties ==============================================================================================
    public void RestorePropertiesInEditor(Soup savedProperties, Soup savedProps)
	{
        if (m_bDebug) Print("restorePropertiesInEditor","");
		if (!m_bUseFrequenciesProp) return;
		
		if (savedProps.GetIndexForNamedTag("useAlsCodes"))
		 	m_bUseFrequenciesProp = savedProps.GetNamedTagAsBool("useAlsCodes");
		if (savedProps.GetIndexForNamedTag("fr40"))
		 	m_nFr40 = savedProps.GetNamedTagAsInt("fr40");
		if (savedProps.GetIndexForNamedTag("fr60"))
		 	m_nFr60 = savedProps.GetNamedTagAsInt("fr60");
		if (savedProps.GetIndexForNamedTag("fr70"))
		 	m_nFr70 = savedProps.GetNamedTagAsInt("fr70");
		if (savedProps.GetIndexForNamedTag("fr80"))
		 	m_nFr80 = savedProps.GetNamedTagAsInt("fr80");
		SetCurrentAlsFreeBlocks();
		if (m_bDebug) Print("setAlsPropertiesIntProps","m_nFr40="+m_nFr40+",m_nFr60="+m_nFr60+",m_nFr70="+m_nFr70+",m_nFr80="+m_nFr80);
	}

	public void GetProperties(Soup db)
    {
        if (m_bDebug) Print("GetProperties","");
		db.SetNamedTag("useAlsCodes", m_bUseFrequenciesProp);
		db.SetNamedTag("fr40", m_nFr40);
		db.SetNamedTag("fr60", m_nFr60);
		db.SetNamedTag("fr70", m_nFr70);
		db.SetNamedTag("fr80", m_nFr80);		
    }

	public void SetProperties(Soup db)
    {
        if (m_bDebug) Print("SetProperties","");
		bool bAutoblock = db.GetNamedTagAsBool("autoblock", true);
		m_bUseFrequenciesProp = db.GetNamedTagAsBool("useAlsCodes", m_bUseFrequenciesProp) or !bAutoblock;
		m_bUseFrequenciesCur = m_bUseFrequenciesProp;
		m_nFr40 = db.GetNamedTagAsInt("fr40", m_nFr40);
		m_nFr60 = db.GetNamedTagAsInt("fr60", m_nFr60);
		m_nFr70 = db.GetNamedTagAsInt("fr70", m_nFr70);
		m_nFr80 = db.GetNamedTagAsInt("fr80", m_nFr80);
		SetCurrentAlsFreeBlocks();
		if (m_bDebug) Print("setAlsPropertiesInt","m_nFr40="+m_nFr40+",m_nFr60="+m_nFr60+",m_nFr70="+m_nFr70+",m_nFr80="+m_nFr80);
    }

	public void SetPropagatedPropertiesInEditor(Soup soup, Soup savedProps, string par, bool all)
	{
		if (all or par == "useCodes")
		{
			m_bUseFrequenciesProp = soup.GetNamedTagAsBool("UseCodes") or !m_interace.GetAutoblockCur();
		}
		if (m_bUseFrequenciesProp)
		{
			if (all or par == "fr40")
			{
				savedProps.SetNamedTag("Fr40", m_nFr40); 
				m_nFr40 = soup.GetNamedTagAsInt("Fr40");
			}
			if (all or par == "fr60")
			{
				savedProps.SetNamedTag("Fr60", m_nFr60); 
				m_nFr60 = soup.GetNamedTagAsInt("Fr60");
			}
			if (all or par == "fr70")
			{
				savedProps.SetNamedTag("Fr70", m_nFr70); 
				m_nFr70 = soup.GetNamedTagAsInt("Fr70");
			}
			if (all or par == "fr80")
			{
				savedProps.SetNamedTag("Fr80", m_nFr80);
				m_nFr80 = soup.GetNamedTagAsInt("Fr80");
			}
		}
	}
	//#endregion Properties
};