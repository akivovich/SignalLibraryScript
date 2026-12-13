include "library.gs"
include "signal.gs"
include "train.gs"
include "trackside.gs"
include "GSTrackSearch.gs"
include "trackmark.gs"
include "zmvsignallibraryinterface.gs"
include "zmvSignalInterface.gs"
include "zmv_interface.gs"
include "ZmvMarker.gs"
include "zmv_extension_interface.gs"

//#region ZmvBaseLibrary ==================================================================================
class ZmvBaseLibrary isclass ZmvInterface
{    
	//#region State =========================================================================+=============
	ZmvSignalInterface m_signal, m_prevSignal, m_nextRepeater;

    Asset m_asset;

    ZmvLensesData   m_allLenses;
    ZmvLensesData[] m_signalTypes;
    
    Train m_nextTrain;
	Train m_enteredTrain;		//entered Train
	Train m_blockedByTrain; 	//blocked by Train corresponded path
	bool  m_bEnteredTrainStopped;

    bool m_bDebug;
	bool m_bReady, 				  //ready to work
		 m_bFirtStateUpdate;	  //first signal state update after ready to work
    bool m_bContainsRoutePointer; //has Route pointer device
    bool m_bAutoblockProp, 		  //Autoblock mode
		 m_bAutoblockCurrent; 	  //Autoblock mode currently (may be changed by command)

    bool m_bSemiAutomatType,     //semiautomat Signal type
    	 m_bSemiAutoProp,	     //semiautomat mode from properties
		 m_bSemiAutoCurrent,     //semiautomat mode currently (may be changed by command)
		 m_bUseSemiRY,			 //use RY on m_bSemiAutoCurrent = true
		 m_bContainsLenseB,		 //contains Blue lense
		 m_bContainsLensePS,     //contains White PS lense
		 m_bCanUseSemiRY;		 //can use m_bUseSemiRY

    bool m_nWaitSecProp = 2,	 //Checker sleeping interval (sec) from properties
         m_nWaitSecRedProp = 4;	 //Checker sleeping interval (sec) on Red state from properties

	bool m_bRepeater; 			 //repeats next signal state
		
	bool m_bOpenedProperties = false;
	bool m_bCancel = false; 
	bool m_bSuveyor;			 //if opened in Editor
		
	bool m_bNextVehicle;		 //next object is Vehicle
	bool m_bJunctionBack;		 //previous block contains Junction Switch 
	int	 m_nJunctionToward = -1; //current block contains Junction Switch: -1:not checked, 0:not found, 1:found	
    int  m_nLensesManualState = -1; //lenses manual state
	int  m_nLensesState = -1;  	 //lenses state
    int  m_nFreeBlocks;	    	 //free blocks toward
	int  m_nAlsCode = -1;        //current ALS Code
	bool m_bPS = false; 		 //turned on PS
	int  m_nMaxFreeBlocks = MAX_FREE_BLOCKS;			 //max free blocks according to ALS frequencies

    ZmvMarker m_nextMarker, m_ManualMarker;

	object m_nextObject;
	Soup   m_savedProperties;

	//Extensions. All of them are in m_extensions (indexed by ZmvExtensionType), they are processed in a loop
	//by the Properties Editor methods. Other methods use the extension classes directly (null: the extension isn't used).
	ZmvExtensionInterface[] m_extensions;
	ZmvExtensionUseFrqs     m_extFrqs;

	string[] m_ForAllData = new string[0];
	bool m_BlockQueueBusy = false;	
	Train[] m_blockQueue = new Train[0];

	void setSemiAutoMode(bool semiauto);
	bool isJunctionBased(object obj);
    int  getSignalState();
	void checkTrainStopped();
	void onRepeaterPropChanged();
	void updateSignalStateInt(bool force);
	void UpdateLensesState(bool force);
	Soup[] GetEffectsConfigs(Soup config);
	ZmvExtensionInterface getExtByRouteType();

	ZmvSignalInterface processSearchNearestZmvSignal(bool backDir);

	void UpdateVisualState(bool force);
	int  CalcFreeBlocks();
	int  GetNewLensesStateByFreeBlocks();
	void SetInvitationManually(bool set);

    public int  GetZmvLensesState();
    public void ResetSignal();
	public void UpdateSignalState();
	public void SetAutoblockProp(bool autoblock);
	//#endregion
    //#region Debug =======================================================================================    	
	public bool IsDebug()
	{
		string name = m_signal.GetName();
		return name[0,2] == "t_";//"test";// or name == "2";
		//return false;
	}
	/*
	public void Print(string method, Train train, string info)
	{
		if (train)
			Interface.Print(method+"::Train=" + train.GetFrontmostLocomotive().GetName()+","+info);
		else
			Interface.Print(method+"::Train=null,"+info);
	}
	*/
	public void Print(string method, string s)
    {
        Interface.Print("ZmvSignalLibrary::"+method+":"+m_signal.GetName()+":"+s);
    }    

    void PrintArray(string method, string[] s)
    {
        string str = "" + s.size() + ":";
        int i, len = s.size();
        for (i = 0; i < len; i++)
        {
            str = str + s[i] + ",";
        }
        Print(method, str); 
    }
	//#endregion
	//#region Extensions ==================================================================================================
	// Signal type id for ZmvExtesionFactory. Each concrete library defines its own.
	string GetSignalTypeId()
	{
		return "";
	}

	void setExtensionsDebug()
	{
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i]) m_extensions[i].SetDebug(m_bDebug);
		}
	}

	// Creates the set of extensions of the signal type and gets the direct links to the ones used directly.
	void initExtensions(Soup options)
	{
		string typeId = GetSignalTypeId();
		m_extensions = ZmvExtesionFactory.CreateSet(/*signalType=*/typeId, /*interface=*/me, /*options=*/options);
		if (m_bSuveyor)
			m_extensions[ZmvExtensionType.AutoNumber] = ZmvExtesionFactory.GetInstance(/*type=*/ZmvExtensionType.AutoNumber, /*interface=*/me);

		if (m_extensions[ZmvExtensionType.UseFrqs])
		{
			m_extFrqs = cast<ZmvExtensionUseFrqs>(m_extensions[ZmvExtensionType.UseFrqs]);
		}
		
		setExtensionsDebug();
	}

	// Free blocks needed for the signal state, -1: the signal doesn't use the state
	public int GetFreeBlocksToUse(int state)
	{
		ZmvExtensionInterface ext = getExtByRouteType();
		if (ext) return ext.GetFreeBlocksToUse(state);
		return -1;
	}

	// Signal color (GREEN, YELLOW) of the state defined by the extensions, -1: not defined
	int GetUseSignalState(int state)
	{
		ZmvExtensionInterface ext = getExtByRouteType();
		if (ext) return ext.GetSignalState(state);
		return -1;
	}

	bool UseFrequenciesCur()
	{
		if (m_extFrqs) return m_extFrqs.IsUseFrequenciesCur();
		return false;
	}

	void UpdateCurrentAlsFreeBlocks()
	{
		if (m_extFrqs) m_extFrqs.SetCurrentAlsFreeBlocks();
	}

	// Route type when there is no path marker. Signal types override it.
	int/*ZmvExtensionType*/ GetDefaultUseExtensionType()
	{
		return ZmvExtensionType.UseMain;
	}

	int/*ZmvExtensionType*/ GetUseExtensionType()
	{
		if (!m_bSemiAutomatType or !m_nextMarker) return GetDefaultUseExtensionType();
		if (IsDebug()) Print("GetUseExtensionType", "m_nextMarker.IsMain()="+m_nextMarker.IsMain()+",m_nextMarker.IsTurn()="+m_nextMarker.IsTurn()+",m_nextMarker.IsManeuver()="+m_nextMarker.IsManeuver());
		if (m_nextMarker.IsMain())     return ZmvExtensionType.UseMain;
		if (m_nextMarker.IsTurn())     return ZmvExtensionType.UseTurn;
		if (m_nextMarker.IsManeuver()) return ZmvExtensionType.UseShunt;
		return -1;
	}

	ZmvExtensionInterface getExtByRouteType()
	{		
		int/*ZmvExtensionType*/ type = GetUseExtensionType();
		if (IsDebug()) Print("getExtByRouteType", "getExtByRouteType="+type);
		if (type < 0) return null;
		return m_extensions[type];
	}

	public bool IsShuntMode()
	{
		return GetUseExtensionType() == ZmvExtensionType.UseShunt;
	}

	bool IsMainRoute()
	{
		return GetUseExtensionType() == ZmvExtensionType.UseMain;
	}

	public bool IsAutoblockProp()
	{
		return m_bAutoblockProp;
	}

	public void SetAutoblockCurrent(bool autoblock)
	{
		m_bAutoblockCurrent = autoblock;
	}

	// Properties Editor: the value was changed while the dialog is opened -> the dialog was cancelled
	public void CheckCancelOnChange(bool changed)
	{
		if (m_bOpenedProperties and !m_bCancel) m_bCancel = changed;
	}
	//#endregion
    //#region Manual Lenses State =========================================================================
    int  PropIdToLensesState(string id)
    {
        if (id == "nameR") return ZmvSignalType.R;
        if (id == "nameB") return ZmvSignalType.B;
		int state;
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
			{
				state = m_extensions[i].GetLensesStateByPropId(id);
				if (state >= 0) return state;
			}
		}
		return -1;
    }

	public bool IsManualLensesStateActive(int state)
	{
		return m_nLensesManualState == state;
	}

    void setManualLensesState(int state)
    {
		if (m_bDebug) Print("setManualLensesState", "state="+state);
		m_nLensesManualState = state;
        updateSignalStateInt(true);
    }

    void setManualLensesState(string id)
    {
		if (id == "namePS") 
		{
			SetInvitationManually(!m_bPS);
			return;
		}
		int state = PropIdToLensesState(id);
		if (state == m_nLensesManualState) state = -1;
		setManualLensesState(state);
    }
    //#endregion 
	//#region HTML ========================================================================================
    public string GetUseSignalPropertyHTML(string name, string nameId, bool isActive, string value, string valueId, string allPref)
    {
		string nameLink = "live://property/" + nameId;
		string nameColor = "#cede20";
		if (isActive) nameColor = "#0080de";
		string content = HTMLWindow.MakeCell(HTMLWindow.MakeLink(nameLink, "<font color="+nameColor+">"+name+"</font>"),"bgcolor=#555555");
		if (valueId) 
		{
			string valueLink = "live://property/" + valueId;
			content = content + HTMLWindow.MakeCell(HTMLWindow.MakeLink(valueLink, "<font color=#cede20>"+value+"</font>"),"bgcolor=#777777");
		}
		else 
		{
			content = content + HTMLWindow.MakeCell("","bgcolor=#777777");
		}		
        if (allPref != "")
        {			
			m_ForAllData[m_ForAllData.size()] =  valueId + "#" + allPref + ":" + name;
        }
        return HTMLWindow.MakeRow(content);
    }

    public string GetPropertyHTML(string name, string value, string valueId, string allPref)
    {
        string link = "live://property/" + valueId;
        string content = HTMLWindow.MakeCell(HTMLWindow.MakeLink(link, "<font color=#cede20>"+name+"</font>"),"bgcolor=#555555")+
    			         HTMLWindow.MakeCell(HTMLWindow.MakeLink(link, "<font color=#cede20>"+value+"</font>"),"bgcolor=#777777");
        if (allPref != "")
        {			
			m_ForAllData[m_ForAllData.size()] =  valueId + "#" + allPref + ":" + name;
        }
        return HTMLWindow.MakeRow(content);
    }

    public string GetPropertyTitleHTML(string title)
    {
        return HTMLWindow.MakeRow(HTMLWindow.MakeCell("<i><b><font color=#e3f708>  " + title + "</font></b></i>","bgcolor=#555555"));
    }

    public string GetDescriptionHTML(StringTable ST, string content)
	{
 		string str = "<html><body><font color=#ccee00 size=13><p>" + ST.GetString("object-name") + "</p></font><br>" +
                     HTMLWindow.MakeTable(content, "width=100% border=1 cellspacing=1")+
                     "<br><font face=Century Gothic color=#B8B8B8 size=1><b>  © CyriTRAINZ and Akivovich 2026</b></body></html>";		        
       	return str;
	}
	//#endregion
    //#region Edit ========================================================================================
    void SetPropertiesInt(Soup db);	
	
	public Soup GetNeighborProperties()
	{
        if (m_bDebug) Print("GetNeighborProperties", "");
    
        Soup db;
        ZmvSignalInterface nextSignal;
        
        nextSignal = processSearchNearestZmvSignal(true); //previous
        if (nextSignal == null)
        {
            nextSignal = processSearchNearestZmvSignal(false); //next
            if (nextSignal != null)
            {
                if (m_bDebug) Print("GetNeighborProperties", "name="+ nextSignal.GetName());            
                db = nextSignal.GetProperties();
            }
            else
            {
                if (m_bDebug) Print("GetNeighborProperties", "");            
                db = Constructors.NewSoup();
            }
        }
        else
        {
            if (m_bDebug) Print("GetNeighborProperties", "name="+ nextSignal.GetName());            
            db = nextSignal.GetProperties();
        }        
		
		return db;
	}
	
    void setPropertiesFromNeighbor()
    {
        if (m_bDebug) Print("setPropertiesFromNeighbor", "");
    
        Soup db;
        ZmvSignalInterface nextSignal = processSearchNearestZmvSignal(true); //previous
        if (nextSignal == null)
        {
            nextSignal = processSearchNearestZmvSignal(false); //next
            if (nextSignal != null)
            {
                if (m_bDebug) Print("setPropertiesFromNeighbor", "name="+ nextSignal.GetName());            
                db = nextSignal.GetProperties();
            }
            else
            {
                if (m_bDebug) Print("setPropertiesFromNeighbor", "");            
                db = Constructors.NewSoup();
            }
        }
        else
        {
            if (m_bDebug) Print("setPropertiesFromNeighbor", "name="+ nextSignal.GetName());            
            db = nextSignal.GetProperties();
        }        

        SetPropertiesInt(db);
    }

    void propagatePropertiesInEditor(string id)
    {
        if (m_bDebug) Print("propagatePropertiesInEditor","id="+id);
		m_signal.PostMessage(null, "SetPropagatedProperties", id, 0);
    }
	
    void GetPropertiesInt(Soup db)
    {
        if (m_bDebug) Print("GetPropertiesInt","UseFrequenciesCur="+UseFrequenciesCur());

        db.SetNamedTag("autoblock", m_bAutoblockProp);
        db.SetNamedTag("repeater", m_bRepeater);
        db.SetNamedTag("ps", m_bPS);
		db.SetNamedTag("manual_lenses_state", m_nLensesManualState);

		if (!m_bSuveyor)
			db.SetNamedTag("no-fr", !UseFrequenciesCur()); //API only

        if (m_bSemiAutomatType)
		{
			db.SetNamedTag("use-semi-ry", m_bUseSemiRY);
            db.SetNamedTag("semiautomat", m_bSemiAutoProp);
		}

		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
			{
				m_extensions[i].GetProperties(db);
			}
		}
    }

    void SetPropertiesInt(Soup db)
    {
        if (m_bDebug) Print("SetPropertiesInt1","m_bOpenedProperties="+m_bOpenedProperties+",m_bCancel="+m_bCancel);
        		
        bool bAutoblock = db.GetNamedTagAsBool("autoblock", true);
				
		if (m_bOpenedProperties and !m_bCancel)
			m_bCancel = bAutoblock != m_bAutoblockProp;
		
		if (m_bDebug) Print("SetPropertiesInt2","bAutoblock="+bAutoblock+",m_bAutoblockProp="+m_bAutoblockProp+",m_bCancel="+m_bCancel);

		m_bRepeater = db.GetNamedTagAsBool("repeater", false);
		onRepeaterPropChanged();
		SetAutoblockProp(bAutoblock);

		m_nLensesManualState = db.GetNamedTagAsInt("manual_lenses_state", -1);

        if (m_bSemiAutomatType)
        {
			if (m_bCanUseSemiRY) m_bUseSemiRY = db.GetNamedTagAsBool("use-semi-ry", false);
			else 				 m_bUseSemiRY = false;
            bool bSemiAutomat = db.GetNamedTagAsBool("semiautomat", false);
			if (m_bOpenedProperties and !m_bCancel)
				m_bCancel = (m_bSemiAutoProp != bSemiAutomat);
			m_bSemiAutoProp = bSemiAutomat;
            setSemiAutoMode(m_bSemiAutoProp);
        }
		
		//the extensions are processed in the ZmvExtensionType order: "Use" values are known before the frequencies are calculated
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
				m_extensions[i].SetProperties(db);
		}

		if (!m_bSemiAutomatType)
		{
			UpdateCurrentAlsFreeBlocks();
			UpdateLensesState(true);
		}

		if (m_bOpenedProperties)
		{
			if (m_bDebug) Print("SetPropertiesInt4","Cancel="+m_bCancel);
			if (m_bCancel)
				propagatePropertiesInEditor("Cancel");
			else
				propagatePropertiesInEditor("Ok");
				
			m_bCancel = m_bOpenedProperties = false;
		}
    }

    void RestorePropertiesInEditor()
	{
        if (m_bDebug) Print("RestorePropertiesInEditor","");

		if (m_savedProperties.GetIndexForNamedTag("autoblock"))
			SetAutoblockProp(m_savedProperties.GetNamedTagAsBool("autoblock"));
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
			{
				m_extensions[i].RestorePropertiesInEditor(m_savedProperties);
			}
		}
	}

    public void SetPropagatedPropertiesInEditor(Soup soup, string par, bool all) 
    {
        if (m_bDebug) Print("SetPropagatedPropertiesInEditor","par="+par);
		
		if (all or par == "autoblock")
		{
			m_savedProperties.SetNamedTag("autoblock", m_bAutoblockProp); 
			SetAutoblockProp(soup.GetNamedTagAsBool("autoblock"));
		}
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
			{
				m_extensions[i].SetPropagatedPropertiesInEditor(soup, m_savedProperties, par, all);
			}
		}
    }
	
    string getModeString(StringTable ST, bool value)
    {
       if (value)
            return ST.GetString("signal-mode-on");
       return ST.GetString("signal-mode-off");        
    }

    string GetModeContentForEditor(StringTable ST)
    {
		string title = ST.GetString("signal-modes-title"),
			   repeater = getModeString(ST, m_bRepeater),
			   res = GetPropertyTitleHTML(title) +
			   		 GetPropertyHTML(/*name=*/ST.GetString("signal-repeater"), /*value=*/repeater, /*valueId=*/"repeater", /*allPref=*/""); 

		if (!m_bRepeater) 
		{
			string modeAutoblock = getModeString(ST, m_bAutoblockProp), 
				   modeSemiauto = getModeString(ST, m_bSemiAutoProp);
			if (m_bSemiAutomatType)
				res = res + GetPropertyHTML(/*name=*/ST.GetString("signal-semiautomath"), /*value=*/modeSemiauto, /*valueId=*/"semiautomat", /*allPref=*/"");
			res = res + GetPropertyHTML(/*name=*/ST.GetString("signal-autoblock"), /*value=*/modeAutoblock, /*valueId=*/"autoblock", /*allPref=*/title);
		}

        return res;
    }

    string getOptionalContentForEditor(StringTable ST)
    {
        string title = ST.GetString("signal-optional-title"),
			   s = GetPropertyTitleHTML(title) + 
               	   GetPropertyHTML(/*name=*/ST.GetString("signal-all"), /*value=*/ST.GetString("signal-for-all"), /*valueId=*/"forAll", /*allPref=*/title); 

		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
				s = s + m_extensions[i].GetOptionalContentForEditor(ST);
		}

		return s;
    }

	string GetUseSemiRYContentForEditor(StringTable ST, string allPref)
	{
		if (!m_bCanUseSemiRY) return "";        
		string semiRY;		
		if (m_bUseSemiRY) semiRY = ST.GetString("signal-mode-on");
        else              semiRY = ST.GetString("signal-mode-off");        
        return  GetPropertyHTML(/*name=*/ST.GetString("signal-use-semi-ry"), /*value=*/semiRY, /*valueId=*/"semiRY",/*allPref=*/allPref);
	}
    
	// "Use" rows: Semiauto RY option + the rows of all "Use" extensions
	string GetUseSignalsContentForEditor(StringTable ST, string allPref)
	{
		string s = GetUseSemiRYContentForEditor(ST,/*allPref=*/allPref);
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
				s = s + m_extensions[i].GetUseSignalsContentForEditor(ST,/*allPref=*/allPref);
		}
		return s;
	}

	string GetUseOnlyManualSignalsContentForEditor(StringTable ST)
	{
		string content = GetUseSignalPropertyHTML(
							/*name=*/ST.GetString("signal-use-r"), 
							/*nameId=*/"nameR", 
							/*isActive=*/IsManualLensesStateActive(ZmvSignalType.R), 
							/*value=*/"", 
							/*valueId=*/null, 
							/*allPref=*/null
						);
		if (m_bContainsLenseB)
			content = content + 
					  GetUseSignalPropertyHTML(
						/*name=*/ST.GetString("signal-use-b"), 
						/*nameId=*/"nameB", 
						/*isActive=*/IsManualLensesStateActive(ZmvSignalType.B), 
						/*value=*/"",
						/*valueId=*/null,
						/*allPref=*/null
					  );

		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
				content = content + 
						  m_extensions[i].GetUseOnlyManualSignalsContentForEditor(ST);
		}


		if (m_bContainsLensePS)
			content = content + 
					  GetUseSignalPropertyHTML(
						/*name=*/ST.GetString("signal-use-ps"),
						/*nameId=*/"namePS",
						/*isActive=*/m_bPS,
						/*value=*/"",
						/*valueId=*/null,
						/*allPref=*/null
					  );

		return content;
	}

    string GetUseSignalsContentBaseForEditor(StringTable ST) 
    {
		string title = ST.GetString("signal-use-title");
        string content = GetUseSignalsContentForEditor(ST, title);
        if (content != "")
        {
            return GetPropertyTitleHTML(title) + content + GetUseOnlyManualSignalsContentForEditor(ST);
        }                
        return "";
    }

	//#endregion
	//#region Editor Property API =========================================================================
	public void SetAutoblockProp(bool autoblock)
	{
		m_bAutoblockProp = m_bAutoblockCurrent = autoblock;
	}

	string[] getForAllPropertyList() 
	{
        int i, len = m_ForAllData.size();
		string[] temp;
		string[] res = new string[len];
		
		for (i = 0; i < len; i++)
		{
			temp = Str.Tokens(m_ForAllData[i], "#");
			res[i] = temp[1];
		}
		
		return res;
	}

	public string GetPropertyType(string id)
    {
        if (m_bDebug) Print("GetPropertyType","id="+id);

		if (id == "forAll") return "list";
		string res;
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
			{
				res = m_extensions[i].GetPropertyType(id);
				if (res.size()) return res;
			}
		}		
        return "link";
    }
		
    public string GetPropertyName(string id)
    {
        if (m_bDebug) Print("GetPropertyName","id="+id);
		StringTable ST = m_asset.GetStringTable();
		if (id == "forAll") return ST.GetString("signal-list-title");
		string res;
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
			{
				res = m_extensions[i].GetPropertyName(ST, id);
				if (res.size()) return res;
			}
		}
		return "";
	}
	
	public string GetPropertyValue(string id)
	{
		string res;
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
			{
				res = m_extensions[i].GetPropertyValue(id);
				if (res.size()) return res;
			}
		}
		return "";
	}

    public string[] GetPropertyElementList(string id) 
    {
        if (m_bDebug) Print("GetPropertyElementList","id="+id);
		return getForAllPropertyList();
    }

 	public void LinkPropertyValue(string id)
	{		
        if (m_bDebug) Print("LinkPropertyValue","id="+id);        

		if (id == "autoblock")
		{
			SetAutoblockProp(!m_bAutoblockProp);
			int j, count = m_extensions.size();
			for (j = 0; j < count; j++)
			{
				if (m_extensions[j]) m_extensions[j].OnAutoblockPropChanged(m_bAutoblockProp);
			}
		}
        else if (id == "semiautomat")
        {
            m_bSemiAutoProp = !m_bSemiAutoProp;
            setSemiAutoMode(m_bSemiAutoProp);
        }
		else if (id == "repeater")
		{
			m_bRepeater = !m_bRepeater;
			onRepeaterPropChanged();
		}
		else if (id == "semiRY")
		{
			m_bUseSemiRY = !m_bUseSemiRY;
		}
        else if (id[0,4] == "name")
		{
			setManualLensesState(id);
		}
		else
		{
			int i, len = m_extensions.size();
			for (i = 0; i < len; i++)
			{
				if (m_extensions[i] and m_extensions[i].LinkPropertyValue(id))
					break;
			}			
		}

        /*
		else if (TrainUtil.HasPrefix(id, "propagate-"))
        {
            string par = Str.Tokens(id, "-")[1];
            if (m_bDebug) Print("LinkPropertyValue","par="+par);            
            propagatePropertiesInEditor(par);
        }
		*/
 	}

	public void SetPropertyValue(string id, int val)
	{
        if (m_bDebug) Print("SetPropertyValue(int)","id="+id+", val="+val);

		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i] and m_extensions[i].SetPropertyValue(id, val))
				return;
		}

		inherited(id, val);
 	}

	// public void SetPropertyValue(string id, string val)
	// {
    //     if (m_bDebug) Print("SetPropertyValue(string)","id="+id+", val="+val);
 	// }
	
	public void SetPropertyValue(string id, string val, int index)
	{
		if (m_bDebug) Print("SetPropertyValue(string)","id="+id+", val="+val+",index="+index);
		string[] temp = Str.Tokens(m_ForAllData[index], "#");
		propagatePropertiesInEditor(temp[0]);
	}
	//#endregion
    //#region Lenses operations ===========================================================================
    // void showAllLenses()
    // {
    //     if (m_bDebug) Print("showAllLenses", "");
    //     m_signal.ShowAllLenses();
    // }

	void addLenses(ZmvLensesData data)
	{
		string[] lenses = data.GetLenses();
		int i, len = lenses.size();
		for (i = 0; i < len; i++)
		{
			m_allLenses.AddLense(lenses[i]);
		}
	}

	public bool IsLenseInConfig(Soup[] effects, string lense)
	{
		int i, len = effects.size();

		for (i = 0; i < len; i++)
		{
			if (effects[i].GetIndexForNamedTag(lense) >= 0)
				return true;
		}
		return false;
	}

	public bool IsLenseInConfig(string/*ZmvLenseType*/ lense) 
	{ 
		Soup config = m_signal.GetAsset().GetConfigSoup();
		Soup[] effects = GetEffectsConfigs(config);
		return IsLenseInConfig(effects, lense);
	}

	public void AddSignalType(int/*ZmvSignalType*/ signalType, ZmvLensesData data)
	{
		m_signalTypes[signalType] = data;
		addLenses(data);
	}

    void hideAllLenses()
    {
        if (m_bDebug) Print("hideAllLenses", "");
        m_signal.HideAllLenses();
    }
	
	bool ShouldShowAutoblockLenses(int nLensesState)
	{
		if (m_bDebug) Print("ShouldShowAutoblockLenses", "m_bAutoblockCurrent="+m_bAutoblockCurrent+",");
		if (m_bAutoblockCurrent) return true;
		ZmvExtensionInterface ext = getExtByRouteType();
		return ext and ext.ShowInAutoblock(nLensesState);
	}
	
	string[] GetLenses() 
	{
if (m_bDebug) Print("GetLenses", "m_nLensesState=" + m_nLensesState);
		if (m_nLensesState == ZmvSignalType.Off) return new string[0];
		ZmvLensesData lensesData = m_signalTypes[m_nLensesState];
		string[] lenses;
		if (lensesData) 
		{
			lenses = lensesData.GetLenses();
			if (m_bPS) {
				int i, len = lenses.size();
				string[] newLenses = new string[len + 1];
				for (i = 0; i < len; i++) {
					newLenses[i] = lenses[i];
				}
				newLenses[i] = ZmvLenseType.scWf;
if (m_bDebug) PrintArray("GetLenses::newLenses=", newLenses);
				return newLenses;
			}
			return lenses;
		}
		lenses = new string[0];
		lenses[0] = ZmvLenseType.scR;
		if (m_bPS) lenses[1] = ZmvLenseType.scWf;
if (m_bDebug) PrintArray("GetLenses::lenses=", lenses);
		return lenses;
	}

	// Speed limit defined by the extensions for the current lenses state
	int  GetCurrentSpeedLimitByLensesState()
	{
		ZmvExtensionInterface ext = getExtByRouteType();
		int limit;
		if (ext) limit = ext.GetSpeedLimit(/*state=*/m_nLensesState, /*freeBlocks=*/m_nFreeBlocks);
		else	 limit = 0;

		if (IsDebug()) Print("GetCurrentSpeedLimitByLensesState", "limit="+limit);
		return limit;
	}

	int  GetCurrentSpeedLimit()
	{
		if (m_bPS) return 20;
		if (!UseFrequenciesCur()) return GetCurrentSpeedLimitByLensesState();
		switch (m_nAlsCode) 
		{
			case ZmvAls.ALS_80: return 80;
			case ZmvAls.ALS_70: return 70;
			case ZmvAls.ALS_60: return 60;
			case ZmvAls.ALS_40: return 40;
			case ZmvAls.ALS_0:  return 0;
			default: break;
		}
		return 20;
	}

    void ShowLenses()
    {
		string[] lenses = GetLenses();
		int limit = GetCurrentSpeedLimit();
		int state;
		if (limit > 0) state = getSignalState();
		else		   state = m_signal.RED;
if (m_bDebug) Print("ShowLenses", "m_nLensesState="+m_nLensesState+",state="+state+",limit="+limit);
		m_signal.SetLensesState(lenses, state, limit);
    }

    void clrRouteNumber()
    {
if (m_bDebug) Print("clrRouteNumber", "");
        m_signal.ClrRouteNumber();
    }

    void setRouteNumber()
    {
if (m_bDebug) Print("setRouteNumber", "m_nextMarker="+!!m_nextMarker);
        m_signal.SetRouteNumber(m_nextMarker);
    }
	//#endregion
    //#region Main Process ================================================================================
	ZmvSignalInterface processSearchNearestZmvSignal(bool backDir)
    {
		if (m_bDebug) Print("searchNearestZmvSignal", "backDir="+backDir);
		ZmvSignalInterface signal = null;
		if (backDir) m_bJunctionBack = false;
        GSTrackSearch thesearch = m_signal.BeginTrackSearch(!backDir);
		object nextObject;
		while (true)
		{
			nextObject = thesearch.SearchNext();
			if (!nextObject) break;
			if (backDir and !m_bJunctionBack) m_bJunctionBack = isJunctionBased(nextObject);
			if (!nextObject.isclass(ZmvSignalInterface)) continue;
			signal = cast<ZmvSignalInterface>(nextObject);
			if (m_bDebug) Print("searchNearestZmvSignal", "nextSignal="+ signal.GetName());
			if (thesearch.GetFacingRelativeToSearchDirection() != backDir)
			{
				Soup soup = signal.GetProperties();
				bool isRepeater = soup.GetNamedTagAsBool("repeater", false);
				if (isRepeater)
				{
					if (!backDir) 
					{
						if (m_bDebug) Print("searchNearestZmvSignal", "OK nextRepeater="+signal.GetName());
						m_nextRepeater = signal;
						continue;
					}
				}
				break;
			}
		}
        if (nextObject == me) signal = null;
		if (m_bDebug) 
		{
			if (signal)
				Print("searchNearestZmvSignal", "result="+signal.GetName());
			else
				Print("searchNearestZmvSignal", "NOT FOUND");
		}

        return signal;
    }

	bool SupportsAutoNumbering()
	{
		return true;
	}

	bool UseRouteMarker()
	{
		if (m_bDebug) Print("UseRouteMarker", "m_bSemiAutomatType="+m_bSemiAutomatType);
		return m_bSemiAutomatType;
	}

	int  GetCheckerInterval()
	{
		int interval = 0;
		if (!m_bRepeater)
		{
			if (!m_bReady) interval = 2;
			else if (!m_bSemiAutoCurrent and (m_nJunctionToward > 0 or m_enteredTrain or m_nFreeBlocks < m_nMaxFreeBlocks))
			{
				if (m_enteredTrain and m_nFreeBlocks > 0)   interval = 1;
				else if (m_nLensesState == ZmvSignalType.R) interval = m_nWaitSecRedProp;
				else interval = m_nWaitSecProp;
			}
			if (interval == 0 and m_bUseSemiRY) interval = m_nWaitSecRedProp;
			//no train, no autoblock and no ALS code: it's enough to check rarely
			if (interval > 0 and !m_enteredTrain and !m_bAutoblockCurrent and m_nAlsCode == ZmvAls.ALS_0)
				interval = m_nWaitSecRedProp;
		}
if (m_bDebug) Print("GetCheckerInterval", "m_bSemiAutoCurrent="+m_bSemiAutoCurrent+",m_nJunctionToward="+m_nJunctionToward+",m_enteredTrain="+!!m_enteredTrain+",m_nFreeBlocks="+m_nFreeBlocks+",m_nMaxFreeBlocks="+m_nMaxFreeBlocks+",interval="+interval);
		return interval;
	}

    Train getNextTrain()
    {
        if (m_bDebug) Print("getNextTrain", "");

        Train nextTrain = null;
		GSTrackSearch thesearch = m_signal.BeginTrackSearch(true);
		object nextObject = thesearch.SearchNext();
		while (nextObject != null)
		{
			if (nextObject.isclass(Signal))
			{
                if (thesearch.GetFacingRelativeToSearchDirection())
                {
                    if (m_bDebug) Print("getNextTrain", "nextSignal="+ (cast<Signal>(nextObject)).GetName());
                    break;
                }
			}
			else if (nextObject.isclass(Vehicle))
            {
                if (m_bDebug) Print("getNextTrain", "nextVehicle="+ (cast<Vehicle>(nextObject)).GetName());
				nextTrain = (cast<Vehicle>(nextObject)).GetMyTrain();
				break;
            }
			nextObject = thesearch.SearchNext();
		}

        return nextTrain;            
    }

	void onRepeaterPropChanged() 
	{
		if (m_bDebug) Print("onRepeaterPropChanged", "m_nextRepeater="+!!m_nextRepeater);
		UpdateSignalState();
	}

	// The max free blocks count is the max of the frequencies and all "Use" values of the extensions
	int  FixMaxFreeBlocks(int max)
	{
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i]) max = m_extensions[i].FixMaxFreeBlocks(max);
		}
		return max;
	}

	public bool PropagateAutoblockIfNeed()
	{
		if (m_bAutoblockProp or !m_bAutoblockCurrent) return false;
		Train train = getNextTrain();
		if (train)
		{
			ZmvSignalInterface nextSignal = processSearchNearestZmvSignal(false);
			if (m_bDebug and nextSignal) Print("PropagateAutoblockIfNeed", "nextSignal=" + nextSignal.GetName());
			if (nextSignal) m_signal.PostMessage(nextSignal, "SetAutoblock", "auto", 0);
		}
		return true;
	}

	public void SetMaxFreeBlocks(int maxFromFrqs) 
	{
		m_nMaxFreeBlocks = FixMaxFreeBlocks(maxFromFrqs) + 1;
	}

	void processNextMarker(ZmvMarker marker) 
	{
		if (marker and m_ManualMarker) marker = m_ManualMarker;
		if (marker == m_nextMarker) return;
		if (m_bDebug)
		{
			if (marker) Print("processNextMarker", "marker="+marker.GetName());
			else		Print("processNextMarker", "no marker");	
		}

		m_nextMarker = marker;
		UpdateCurrentAlsFreeBlocks();
	}

	bool processNextSignal(ZmvSignalInterface signal, bool bMarker)
	{
		bool isRepeater = signal.IsRepeater();
		if (m_bDebug) Print("processNextSignal", "signal="+ signal.GetName()+",bMarker="+bMarker+",isRepeater="+isRepeater);
		if (isRepeater)
		{
			if (!m_nextRepeater) m_nextRepeater = signal;
			return false;
		}
		if (!UseRouteMarker())
			return false;
		if (!bMarker) processNextMarker(signal.GetPathMarker());
		return true;
	}

	bool isJunctionBased(object obj) 
	{
		return obj.isclass(JunctionBase) or (obj.isclass(SceneryWithTrack) and (cast<SceneryWithTrack>(obj)).GetAttachedJunctions().size() > 0);
	}

    void processSearchNextObject()
    {
        bool bVehicle = false,
			 bSignal  = false,
			 bMarker  = false,
			 bUseRouteMarker = UseRouteMarker();

		if (m_bDebug ) Print("processSearchNextObject", "m_nJunctionToward="+m_nJunctionToward);

        GSTrackSearch thesearch = m_signal.BeginTrackSearch(true);
		object nextObject = thesearch.SearchNext();
		while (nextObject != null)
		{
			if (m_nJunctionToward < 0 and isJunctionBased(nextObject))
			{
				if (m_bDebug) Print("processSearchNextObject_1", "JunctionBase found");
				m_nJunctionToward = 1;
			}
			else if (nextObject.isclass(ZmvMarker))
			{
				if (!bMarker and bUseRouteMarker and thesearch.GetFacingRelativeToSearchDirection())
				{
					bMarker = true;
					processNextMarker(cast<ZmvMarker>(nextObject));
				}
            }
			else if (nextObject.isclass(Signal))
			{
                if (thesearch.GetFacingRelativeToSearchDirection())
                {
					ZmvSignalInterface signal = cast<ZmvSignalInterface>(nextObject);
					if (signal) 
					{
						bSignal = processNextSignal(signal, bMarker);
						bMarker = !!m_nextMarker;
					}
					else
					{
						bSignal = true;
					}
					break;
                }
			}
			else if (nextObject.isclass(Vehicle))
            {
				if (m_bDebug) Print("processSearchNextObject", "nextVehicle="+ (cast<Vehicle>(nextObject)).GetName() + ",distance="+thesearch.GetDistance());
                bVehicle = true;
				break;
            }
			nextObject = thesearch.SearchNext();
		}

		if (bUseRouteMarker and !bMarker and m_nextMarker) processNextMarker(null);
		if (m_nJunctionToward < 0) m_nJunctionToward = 0;
		m_bNextVehicle = bVehicle;
		m_nextObject = nextObject; 
		if (m_bDebug ) Print("processSearchNextObject1", "m_bNextVehicle="+m_bNextVehicle+",m_bEmptyNextObject="+!m_nextObject+",m_nJunctionToward="+m_nJunctionToward+",bMarker="+bMarker);
    }

	void updateSignalStateInt(bool force)
	{
		if (m_bDebug) Print("updateSignalStateInt", "m_bReady="+m_bReady+",force="+force);
		if (m_bReady)
		{
			if (!m_bRepeater) processSearchNextObject();
			UpdateVisualState(force);
		}
		m_signal.SetCheckerWorkMode(GetCheckerInterval());
	}

	//#endregion
    //#region Lenses State operations =====================================================================    	
	bool updateFreeBlocksCount()
	{
		int freeBlocks = CalcFreeBlocks();
		if (m_bDebug) Print("updateFreeBlocksCount","m_nFreeBlocks="+m_nFreeBlocks+",freeBlocks="+freeBlocks+",m_prevSignal="+!!m_prevSignal+",m_bJunctionBack="+m_bJunctionBack);
		if (m_nFreeBlocks == freeBlocks) return false;
		int freeBlocksPrev = m_nFreeBlocks;
		m_nFreeBlocks = freeBlocks;
		if (m_prevSignal and !m_bJunctionBack)
			m_signal.PostMessage(m_prevSignal, "FreeBlocksChanged", (string)freeBlocks, 0);
		m_signal.UpdateBrowser();

		if (m_bDebug) Print("updateFreeBlocksCount1","m_nFreeBlocks="+m_nFreeBlocks+",res="+(freeBlocksPrev <= m_nMaxFreeBlocks or freeBlocks <= m_nMaxFreeBlocks));

		return freeBlocksPrev <= m_nMaxFreeBlocks or freeBlocks <= m_nMaxFreeBlocks;
	}

    int  GetNewLensesStateByFreeBlocks()
    {
        if (m_bDebug) Print("GetNewLensesStateByFreeBlocks", "m_nFreeBlocks="+m_nFreeBlocks);
		if (m_nextMarker and m_nextMarker.IsClosed()) return ZmvSignalType.R; //Closed route: R only
		//only the extensions of the current route type choose the state
		ZmvExtensionInterface ext = getExtByRouteType();
		int state;
		if (!ext) state = ZmvSignalType.R;
		else 	  state = ext.GetLensesStateByFreeBlocks(/*freeBlocks=*/m_nFreeBlocks);
		if (state > 0) return state;
        return ZmvSignalType.R;
    }
	
    int  getNewLensesStateByFreeBlocks()
    {
        if (m_bDebug) Print("getNewLensesStateByFreeBlocks", "m_bAutoblockCurrent="+m_bAutoblockCurrent+",m_bSemiAutoCurrent="+m_bSemiAutoCurrent);
		int newState = GetNewLensesStateByFreeBlocks();
        if (m_bDebug) Print("getNewLensesStateByFreeBlocks_1", "newState="+newState+",m_nFreeBlocks="+m_nFreeBlocks+",ShouldShowAutoblockLenses="+ShouldShowAutoblockLenses(newState));
		if (!m_bSemiAutoCurrent and m_nFreeBlocks > 0 and !ShouldShowAutoblockLenses(newState)) return ZmvSignalType.B;
        return newState;
    }
	
	void processNextVehicle()
	{
		Vehicle vehicle = cast<Vehicle>(m_nextObject);
		Train train = vehicle.GetMyTrain();
		Vehicle front = train.GetFrontmostLocomotive();
		if (m_bDebug) Print("processNextVehicle", "m_bAutoblockProp="+m_bAutoblockProp+",m_bAutoblockCurrent="+m_bAutoblockCurrent+",train == m_nextTrain:"+(train == m_nextTrain));
		if (train == m_nextTrain) return;
		if (PropagateAutoblockIfNeed())
			m_bAutoblockCurrent = false;
		if (train.GetVehicles().size() == 1 or vehicle != front)
		{
			if (m_bSemiAutoProp and !m_bSemiAutoCurrent) setSemiAutoMode(true);
			if (!m_bAutoblockProp and m_bAutoblockCurrent) 
			{
				m_bAutoblockCurrent = m_bAutoblockProp;
				ZmvSignalInterface nextSignal = processSearchNearestZmvSignal(false);
				if (nextSignal) front.PostMessage(nextSignal, "SetAutoblock", "", 0);
			}
			m_nextTrain = train;
		}
	}

    int  getRepeaterLensesState()
	{
		if (m_bDebug)
		{
			if (!m_prevSignal) Print("processNewLengetRepeaterLensesState","NO m_prevSignal");
			else			   Print("processNewLengetRepeaterLensesState","m_prevSignal="+m_prevSignal.GetName());
		}
		if (!m_prevSignal) return ZmvSignalType.Off;
		int state = m_prevSignal.GetLensesState();
		if (state < 0) state = ZmvSignalType.R;
		if (m_bDebug) Print("processNewLengetRepeaterLensesState1","state="+state);
		return state;
	}

    int  processNewLensesState()
    {
		if (m_bDebug) Print("ProcessNewLensesState","m_bPS="+m_bPS+",m_bEmptyNextObject="+!m_nextObject+",m_bSemiAutoCurrent="+m_bSemiAutoCurrent+",m_bNextVehicle="+m_bNextVehicle+",m_bRepeater="+m_bRepeater);		
		
		if (m_nLensesManualState >= 0) return m_nLensesManualState;

		int nNewLensesState;
		if (m_bRepeater)
		{
			nNewLensesState = getRepeaterLensesState();
			if (m_bDebug) Print("processNewLensesState::repeater","nNewLensesState="+nNewLensesState);
			return nNewLensesState;
		}
		if (!m_nextObject) return ZmvSignalType.R;
		if (!m_bSemiAutomatType and !ShouldShowAutoblockLenses(ZmvSignalType.Off)) return ZmvSignalType.Off;
		nNewLensesState = ZmvSignalType.R;
		if (UseRouteMarker() and m_nextMarker and m_nextMarker.IsClosed()) return ZmvSignalType.R;
		bool bSemiRY = false;
		if (m_bNextVehicle) //next object is Vehicle
		{
			if (m_bDebug) Print("$$ProcessNewLensesState$$","NextObject-Vehicle");
			if (m_bPS and m_nextObject and m_enteredTrain)
			{
				Train train = (cast<Vehicle>(m_nextObject)).GetMyTrain();
				if (train.GetId() == m_enteredTrain.GetId())
				{
					m_bPS = false;
					ShowLenses();
				}				
			}
			if ((m_bSemiAutoProp and !m_bSemiAutoCurrent) or (!m_bAutoblockProp and m_bAutoblockCurrent))
			{
				processNextVehicle();
			}
		}
		else  //next object is Signal
		{			
			bSemiRY = m_bUseSemiRY and m_bSemiAutoCurrent and !m_bEnteredTrainStopped and !m_bNextVehicle;
			if (bSemiRY) nNewLensesState = ZmvSignalType.RY;
			else		 nNewLensesState = getNewLensesStateByFreeBlocks();
		}

		if (m_bDebug) Print("ProcessNewLensesState","nNewLensesState="+nNewLensesState+",bSemiRY="+bSemiRY);

        return nNewLensesState;
    }
	
	void UpdateLensesState(bool force)
	{
		int newState = processNewLensesState();
		if (m_bDebug) Print("updateLensesState","force="+force+",m_nLensesState="+m_nLensesState+",newState="+newState);
		if (!force and m_nLensesState == newState) return;
		if (m_bSemiAutomatType and m_bSemiAutoProp and m_nLensesState != ZmvSignalType.R and newState == ZmvSignalType.R)
		{
			m_bSemiAutoCurrent = true;
		}
		bool stateChanged = m_nLensesState != newState;
		if (m_bDebug) Print("updateLensesState1","stateChanged="+stateChanged+",m_nextRepeater="+!!m_nextRepeater);
		if (force or stateChanged)
		{
			m_nLensesState = newState;
			ShowLenses();
			if (m_nextRepeater) 
				m_nextRepeater.UpdateSignalState();
		}
	}

	bool UpdateAlsCode()
	{
		int  cur = m_nAlsCode;
		if (m_bPS) 				  
			m_nAlsCode = ZmvAls.ALS_0;
		else if (!m_extFrqs)
			m_nAlsCode = ZmvAls.ALS_OC;
		else
			m_nAlsCode = m_extFrqs.GetAlsCodeByFreeBlocks(IsMainRoute(), m_nFreeBlocks);

		if (m_bDebug) Print("updateAlsCode","m_nAlsCode="+m_nAlsCode+",m_bPS="+m_bPS+",UseFrequenciesCur="+UseFrequenciesCur());
		return cur != m_nAlsCode;
	}

	void updateRoutePointerState() 
	{
		if (m_bDebug) Print("updateRoutePointerState","m_nextMarker="+!!m_nextMarker);
		bool clear = m_nextMarker == null or 
					 m_nextMarker.IsClosed() or
					 m_nLensesState == ZmvSignalType.R or
					 m_nLensesState == ZmvSignalType.RY or
					 (m_nLensesState == ZmvSignalType.R and !m_bPS);
		if (clear)
			clrRouteNumber();
		else
			setRouteNumber();
	}

	void UpdateVisualState(bool force)
	{
		if (!m_bRepeater)
		{
        	if (m_bSemiAutoCurrent and m_bUseSemiRY and m_enteredTrain and !m_bEnteredTrainStopped) checkTrainStopped();
			if (m_bDebug) Print("UpdateVisualState","force="+force);		
			if (!updateFreeBlocksCount() and !force) return;
			if (m_bDebug) Print("UpdateVisualState1","m_nFreeBlocks="+m_nFreeBlocks+",m_nAlsCode="+m_nAlsCode);
			force = UpdateAlsCode() or force;
		}
		UpdateLensesState(force);
		if (m_bContainsRoutePointer) updateRoutePointerState();
		m_signal.UpdateBrowser();
	}
    
    int  GetSignalStateByLensesState()
    {
		int state;
		if (m_nLensesState == ZmvSignalType.B or m_nLensesState == ZmvSignalType.Off)
		{
			if (m_bDebug) Print("GetSignalStateByLensesState:BLUE:","m_nAlsCode="+m_nAlsCode);
			switch (m_nAlsCode)
			{
				case ZmvAls.ALS_80:
				case ZmvAls.ALS_70:
				case ZmvAls.ALS_60:
					state = m_signal.GREEN;
					break;
				case ZmvAls.ALS_40:
					state = m_signal.YELLOW;
					break;
				default:
					state = m_signal.RED;
					break;
			}
		}
		else
		{
			state = GetUseSignalState(m_nLensesState);
			if (state < 0) state = m_signal.RED;
		}
        if (m_bDebug) Print("GetSignalStateByLensesState:","m_nLensesState="+m_nLensesState+",state="+state);
        return state;
    }

    int  getSignalState()
    {
        int nSignalState;

        if (m_nLensesState < 0 or m_nLensesState == ZmvSignalType.R)
            nSignalState = m_signal.RED;
        else
            nSignalState = GetSignalStateByLensesState();
        
        if (m_bDebug) Print("getSignalState", "nSignalState="+ nSignalState);

        return nSignalState;
    }
	
	//#endregion	
	//#region AutoMode ====================================================================================
	void setManualPathMarker(string name)
	{
		if (name != "") 
		{
			m_ManualMarker = cast<ZmvMarker>(Router.GetGameObject(name));
			if (!m_ManualMarker) m_signal.Exception("Path Marker '"+ name +"' not found");
		}
		else 
		{
			m_ManualMarker = null;
		}
		UpdateSignalState();
	}

	void setAutoblock()
	{
		if (m_bDebug) Print("setAutoblock","");
		m_bAutoblockCurrent = true;
		UpdateSignalState();
	}

    void setSemiAutoMode(bool semiauto)
    {
        if (m_bDebug) Print("setSemiAutoMode","semiauto="+semiauto);
        m_bSemiAutoCurrent = semiauto;
		if (m_bSemiAutoCurrent)
        {
            m_nextObject = null;
			m_nLensesState = ZmvSignalType.R;
            ShowLenses();
			if (m_bContainsRoutePointer) clrRouteNumber();
        }
        else
        {
            UpdateSignalState();
        }
		ResetSignal();
    }	
	//#endregion	
	//#region Browser =====================================================================================
	string GetDetailsRow(string key, string val)
	{
		return "<tr><td><font color=#cede20><b>"+key+"</b></font></td><td><font color=#cede20><b><i>"+val+"</i></b></font></td></tr>";
	}
	
	string GetDetailsLink(string id, string str)
	{
		return  "<tr><td><font color=#ce9e20><b><a href='live://"+id+"'>" + str + "</a></b></font></td><td></td></tr>";
	}
	
	string GetTrainDisplayName(Train train)
	{
		return train.GetFrontmostLocomotive().GetName() + "(" +  train.GetTrainDisplayName() + ")";
	}
	
	string GetBlockedTrainDisplayName()
	{
		if (m_blockedByTrain)
		{
			return GetTrainDisplayName(m_blockedByTrain);
		}
		
		return "---";
	}
	
	string GetBlockedTrainsRows(StringTable ST)
	{
		string s = "";
		m_BlockQueueBusy = true;
		int i, len = m_blockQueue.size();
		
		for (i = 0; i < len; i++)
		{
			s = s + GetDetailsRow(ST.GetString("par_blocked-queue"), GetTrainDisplayName(m_blockQueue[i]));
		}
		m_BlockQueueBusy = false;		
		
		return s;
	}
	
	string GetCurrentStateDisplayValue(StringTable ST)
	{
        if (m_nLensesState == ZmvSignalType.B) return ST.GetString("signal-state-b");
		ZmvExtensionInterface ext = getExtByRouteType();
		if (ext) 
		{
			string res = ext.GetStateDisplayValue(ST, m_nLensesState);
			if (res.size()) return res;
		}		 
		return ST.GetString("signal-state-r");
	}
	
	string getDebugLink()
	{
		if (!m_bDebug)
			return GetDetailsLink("debug_on",  "Debug ON");
		return GetDetailsLink("debug_off",  "Debug OFF");
	}
	
	string getAutomatLink(StringTable ST)
	{
		if (m_bSemiAutoCurrent)
			return GetDetailsLink("automat_on",  ST.GetString("par_automat_on"));
		return GetDetailsLink("automat_off",  ST.GetString("par_automat_off"));	
	}
	
	string getInvitationLink(StringTable ST)
	{
		if (!m_bContainsLensePS) return "";
		if (!m_bPS)
			return GetDetailsLink("invitation_on",  ST.GetString("par_invitation_on"));
		return GetDetailsLink("invitation_off",  ST.GetString("par_invitation_off"));
	}
	
	string getFreeBlocksValue() 
	{
		if (m_nFreeBlocks > MAX_FREE_BLOCKS)
			return MAX_FREE_BLOCKS + "+";
		return (string)m_nFreeBlocks;
	}

	string GetAutoModeContent(StringTable ST)
	{
		if (m_bSemiAutomatType) return getAutomatLink(ST);
		return "";
	}

	string getViewDetailsInt(StringTable ST)
	{
		string s = GetDetailsRow(ST.GetString("par_name"), m_signal.GetName());		
		s = s + GetDetailsRow(ST.GetString("current-state"), GetCurrentStateDisplayValue(ST));
		if (!m_bRepeater) 
		{
			s = s + GetDetailsRow(ST.GetString("signal-als-code"), ZmvAls.GetDisplayValue(m_nAlsCode));
			s = s + GetDetailsRow(ST.GetString("signal-free-blocks"), getFreeBlocksValue());
		}
		else
		{
			s = s + GetDetailsRow(ST.GetString("signal-repeater"), ST.GetString("signal-mode-on"));
		}		
		if (m_prevSignal) s = s + GetDetailsRow(ST.GetString("par_prev_signal"), m_prevSignal.GetName());
		else			  s = s + GetDetailsRow(ST.GetString("par_prev_signal"), "---");		
		//SemiAutomatProp
		if (m_bSemiAutomatType)
		{
			if (m_nextMarker) 
				s = s + GetDetailsRow(ST.GetString("par_marker"), m_nextMarker.GetName());
			else
				s = s + GetDetailsRow(ST.GetString("par_marker"), "---");
			//s = s + GetDetailsRow(ST.GetString("signal-semiautomath"), getModeString(ST, m_bSemiAutoCurrent));
			s = s + GetDetailsRow(ST.GetString("par_blocked"), GetBlockedTrainDisplayName());
			s = s + GetBlockedTrainsRows(ST);
			s = s + GetAutoModeContent(ST);
			s = s + getInvitationLink(ST);
		}
		s = s + getDebugLink();

		return s;
	}
	
	public string GetViewDetails()
	{
		return "<html><body><table>"+getViewDetailsInt(m_asset.GetStringTable())+"<table></body></html>";
	}
	//#endregion
    //#region API =========================================================================================
    public bool IsAutoblockCurrent() 
	{ 
		return m_bAutoblockCurrent;
	}

	public ZmvSignalInterface GetSignal()
	{ 
		return m_signal;
	}

	public bool IsProhodnoy()
	{
		return !m_bSemiAutoProp;
	}

	public bool IsRepeaterLib()
	{
		return m_bRepeater;
	}

	public void OnChangeFreeBlocksCount()
	{		
		if (m_bDebug) Print("OnChangeFreeBlocksCount", "");
		UpdateVisualState(false);
		int interval = GetCheckerInterval();
		if (interval > 0) m_signal.SetCheckerWorkMode(interval);
	}

	public void UpdateSignalState()
	{
		if (m_bDebug) Print("UpdateSignalState", "m_bReady="+m_bReady+",m_bRepeater="+m_bRepeater);
		if (!m_bReady) Print("UpdateSignalState", "not ready to work");
//		if (m_bReady) updateSignalStateInt(false);
		if (m_bReady) 
		{
			updateSignalStateInt(m_bFirtStateUpdate);
			m_bFirtStateUpdate = false;
		}
		else
		{
			m_signal.SetCheckerWorkMode(GetCheckerInterval());
		}		  
	}

    public string GetPropertiesContent(StringTable ST) 
    {
        if (m_bDebug) Print("GetPropertiesContent","");
        
		m_bOpenedProperties = true;
		m_savedProperties = Constructors.NewSoup();
		m_ForAllData = new string[0];				
		
        StringTable mST = m_asset.GetStringTable();
        string s = GetModeContentForEditor(mST);
		if (!m_bRepeater)
		{
			s = s + GetUseSignalsContentBaseForEditor(mST);
			string res;
			int i, len = m_extensions.size();
			for (i = 0; i < len; i++)
			{
				if (m_extensions[i]) 
				{
					res = m_extensions[i].GetContentForEditor(mST);
					if (res.size())
						s = s + res;
				}					
			}				
		}

		return  s + getOptionalContentForEditor(mST);
    }

    public int GetZmvLensesState()
    {
		if (m_bDebug) Print("GetLensesStateLib", "m_nLensesState="+m_nLensesState);
        if (m_nLensesState < 0) return ZmvSignalType.R;
		return m_nLensesState;
    }

    public ZmvMarker GetPathMarker() 
    { 
		if (m_bDebug) Print("GetMarker", "");        
        return m_nextMarker;
    }

    public int GetFreeBlocksCount()
    {
        return m_nFreeBlocks;
    }

	int  getFreeBlocksBySignalState()
	{
		Signal signal = cast<Signal>(m_nextObject);
		int state = signal.GetSignalState();
		switch (state)
		{
			case m_signal.GREEN:
				return 2;
			case m_signal.YELLOW:
				return 1;
			default:
				break;
		}
		return 0;
	}

    int  CalcFreeBlocks() //mute
    {
		if (m_bDebug) Print("CalcFreeBlocks", "m_bSemiAutoCurrent="+m_bSemiAutoCurrent+",m_nextObject="+!!m_nextObject+",m_bNextVehicle="+m_bNextVehicle);

		if (m_nLensesManualState >= 0)
		{
			int count = GetFreeBlocksToUse(m_nLensesManualState);
			if (count >= 0) return count;
			if (m_nLensesManualState == ZmvSignalType.B) return m_nMaxFreeBlocks;
			return 0; 
		}

		if (m_bSemiAutoCurrent and m_bUseSemiRY) //Semiauto RY: the signal is open until the train stops
		{
			if (m_bNextVehicle or m_bEnteredTrainStopped) return 0;
			int ry = GetFreeBlocksToUse(ZmvSignalType.RY);
			if (ry < 0) ry = 1;
			return ry;
		}

        if (m_bSemiAutoCurrent or !m_nextObject or m_bNextVehicle)
            return 0;

        int freeBlocks = 0;
		if (m_nextObject.isclass(ZmvSignalInterface))
        {
            ZmvSignalInterface signal = cast<ZmvSignalInterface>(m_nextObject);
			if (!signal) return 0;
			int n = signal.GetFreeBlocksCount();
			if (n > MAX_FREE_BLOCKS) freeBlocks = MAX_FREE_BLOCKS + 1;
			else freeBlocks = n + 1;
		if (m_bDebug) Print("CalcFreeBlocks1", "n="+n+",signal="+signal.GetName()+",freeBlocks="+freeBlocks);
        }
		else if (m_nextObject.isclass(Signal))
		{
            freeBlocks = getFreeBlocksBySignalState() + 1;
		}
        return freeBlocks;
    }

    public string[] GetAllLenses() 
    { 
        if (m_bDebug) Print("GetAllLenses","m_allLenses.GetLenses()="+m_allLenses.GetLenses().size());
        return m_allLenses.GetLenses();
    }	

	public void SetAutomatManually(bool autoMode)
	{
		if (m_bSemiAutoCurrent != autoMode) return;
		m_nextTrain = getNextTrain();
	//Print("SetAutomatManually", m_nextTrain, "");
		setSemiAutoMode(!autoMode);
	}
	
	public void SetAutoblock(bool autoblock)
	{
		m_bAutoblockCurrent = autoblock;
		UpdateLensesState(true);
	}

    public void SetAutoblock(Message msg)
    {
        if (m_bDebug) Print("SetAutoblock", "msg.minor="+msg.minor+",m_bAutoblockProp="+m_bAutoblockProp);
        if (m_bAutoblockProp) return;
//Print("SetAutoblock:m_bAutoblockCurrent","true");				
		m_nextTrain = getNextTrain();
		SetAutoblock(true);
    }
	
	void SetInvitationManually(bool set)
	{
		if (m_bDebug) Print("SetInvitationManually","set="+set);
		m_bPS = set;
		if (set) updateSignalStateInt(true);
		else	 UpdateVisualState(true);
	}

	void checkTrainStopped()
	{
		m_bEnteredTrainStopped = m_enteredTrain and m_enteredTrain.IsStopped();
        if (m_bDebug) Print("checkTrainStopped", "m_bEnteredTrainStopped="+m_bEnteredTrainStopped);
	}

	public void ObjectEnter(Message msg) 
	{		
		if (!msg.src.isclass(Train)) return;
        m_enteredTrain = cast<Train>(msg.src);
		if (m_bDebug) Print("ObjectEnter", "m_enteredTrain="+!!m_enteredTrain);
		m_signal.SetCheckerWorkMode(1);
		if (m_bUseSemiRY and m_enteredTrain) checkTrainStopped();
	}
	
	public void ObjectLeave(Message msg) 
	{
		if (m_bDebug) Print("ObjectLeave", "name="+(cast<GameObject>(msg.src)).GetName()+",m_enteredTrain="+!!m_enteredTrain);
		if (!msg.src.isclass(Train) or !m_enteredTrain) return;
		Train train = cast<Train>(msg.src);
		if (train.GetId() == m_enteredTrain.GetId()) m_enteredTrain = null;
        if (!m_enteredTrain) m_bEnteredTrainStopped = false;
	}
	
    public void TurnOnInvitationSignal(Message msg)
    {
        if (m_bDebug) Print("TurnOnInvitationSignal", "");
		SetInvitationManually(true);
    }
	
	public bool hasPermission(Train train)
	{
        if (m_bDebug) Print("hasPermission", "m_blockedByTrain="+m_blockedByTrain.GetTrainDisplayName()+",name="+train.GetTrainDisplayName());			
		return (!m_blockedByTrain or train == m_blockedByTrain);		 
	}
	
	public void BrowserUrlHandler(Message msg)
	{
		if (msg.minor == "live://automat_on")
			SetAutomatManually(true);
		else if (msg.minor == "live://automat_off")
			SetAutomatManually(false);
		else if (msg.minor == "live://invitation_on")
			SetInvitationManually(true);
		else if (msg.minor == "live://invitation_off")
			SetInvitationManually(false);
		else if (msg.minor == "live://debug_on")
		{
			m_bDebug = true;
			m_signal.SetDebugMode(true);
			setExtensionsDebug();
		}
		else if (msg.minor == "live://debug_off")
		{
			m_bDebug = false;
			m_signal.SetDebugMode(false);
			setExtensionsDebug();
		}
	}
	
    public void SetSemiautoMode(Message msg) 
    {
        if (m_bDebug) Print("SetSemiautoMode", "");
		Train train = (cast<Vehicle>(msg.src)).GetMyTrain();
        if (hasPermission(train))
        {
            setSemiAutoMode(true);
            if (m_bDebug) Print("SetSemiautoMode", "call");
        }
    }

    public void SetAutoMode(Message msg) 
    {
        if (m_bDebug) Print("SetAutoMode", "");
		Train train = (cast<Vehicle>(msg.src)).GetMyTrain();
		if (hasPermission(train))
        {
			m_nextTrain = getNextTrain();

	//Print("SetAutoMode", m_nextTrain, "");
			
            if (m_bDebug) Print("SetAutoMode", "call");
            if (m_bSemiAutoCurrent) setSemiAutoMode(false);
        }
    }

	public bool IsBlocked(Train train) 
    {
        if (m_bDebug)
		{
			if (m_blockedByTrain) Print("IsBlocked", "m_blockedByTrain="+m_blockedByTrain.GetTrainDisplayName()+",name="+train.GetTrainDisplayName() + ",perm="+hasPermission(train));		
			else Print("IsBlocked", "name="+train.GetTrainDisplayName() + ",perm="+hasPermission(train));
		}
		
		return !hasPermission(train);
    }
	
	public bool IsAutomated()
	{
		return !m_bSemiAutoCurrent;
	}
	
	void AddToBlockQueue(Train train)
	{
        while (m_BlockQueueBusy);
		m_BlockQueueBusy = true;
		int i, len = m_blockQueue.size();
		
		for (i = 0; i < len; i++)
		{
			if (m_blockQueue[i] == train)
				break;
		}
		if (i == len)
			m_blockQueue[len] = train;
		m_BlockQueueBusy = false;
	}
	
    public bool SetBlock(Train train, bool addToQueueIfBusy) 
    {
        if (m_bDebug) Print("SetBlock", "name="+train.GetTrainDisplayName()+",addToQueueIfBusy="+addToQueueIfBusy);
		
		if (IsBlocked(train)) 
		{
			if (m_bDebug) Print("SetBlock:Blocked", "addToQueueIfBusy="+addToQueueIfBusy);
			if (addToQueueIfBusy) AddToBlockQueue(train);
			return false;
		}
        m_blockedByTrain = train;
        if (m_bDebug) Print("SetBlock", "name="+train.GetTrainDisplayName());
		return true;
    }

    public void SetBlock(Message msg) 
    {
        Train train = (cast<Vehicle>(msg.src)).GetMyTrain();
		bool  addToQueueIfBusy = (msg.minor == "q");
		SetBlock(train, addToQueueIfBusy);
    }

    public void SetUnblock(Train train) 
    {
        if (m_bDebug) Print("SetUnblock", "m_blockedByTrain="+m_blockedByTrain.GetTrainDisplayName()+",name="+train.GetTrainDisplayName());
		if (m_blockedByTrain == train)
		{
            while (m_BlockQueueBusy);
			m_BlockQueueBusy = true;			
			if (m_blockQueue.size())
			{
				m_blockedByTrain = m_blockQueue[0];
				m_blockQueue[0,1] = null;
			}
			else
			{
				m_blockedByTrain = null;
			}
			m_BlockQueueBusy = false;			
		}
		else
		{
			while (m_BlockQueueBusy); 
			m_BlockQueueBusy = true;
			int i, len = m_blockQueue.size();
			
			for (i = 0; i < len; i++)
			{
				if (m_blockQueue[i] == train)
				{
					m_blockQueue[i,i+1] = null;
					break;				
				}
			}
			m_BlockQueueBusy = false;
		}
    }
	
    public void SetUnblock(Message msg) 
    {
        Train train = (cast<Vehicle>(msg.src)).GetMyTrain();
		if (msg.minor == "A")
			SetAutoMode(msg);
		SetUnblock(train);
    }

	public void OnCTRL(Message msg) 
	{
		if (m_bDebug) Print("OnCTRL", msg.minor);
		string cmd = msg.minor;
		if (cmd == "UpdateState")  { UpdateSignalState(); return; }
		if (cmd == "SetAutoblock") { setAutoblock(); return; }
		
		string value = Str.Tokens(cmd, "^")[1];
		Str.ToLower(value);
		if (TrainUtil.HasPrefix(cmd, "MayOpen"))	{ SetAutomatManually(value == "true"); return; }
		if (TrainUtil.HasPrefix(cmd, "SetPS"))		{ SetInvitationManually(value == "true"); return; }
		if (TrainUtil.HasPrefix(cmd, "SetLns"))		{ setManualLensesState(ZmvSignalType.FromString(value)); return; }
		if (TrainUtil.HasPrefix(cmd, "SetMrk"))		{ setManualPathMarker(value); return; }		
	}

    public void ResetSignal()
    {
        if (m_bDebug) Print("ResetSignal", "");
        m_nFreeBlocks = 0;
		m_nLensesState = -1;
		m_nJunctionToward = -1;
		m_enteredTrain = null;
		m_bEnteredTrainStopped = false;
        m_prevSignal = processSearchNearestZmvSignal(true);
		updateSignalStateInt(true);
    }

    public void SetPropagatedProperties(ZmvSignalInterface src, string par) 
    {
        if (m_bDebug) Print("SetPropagatedProperties", "par="+par);
        
		if (par == "Ok")
		{
			m_savedProperties = Constructors.NewSoup();;
		}	
		else if (par == "Cancel")
		{
			RestorePropertiesInEditor();
			ResetSignal();
			m_savedProperties = Constructors.NewSoup();;
		}
		else
		{		
			SetPropagatedPropertiesInEditor(src.GetProperties(), par, (par == "forAll")); 
			ResetSignal();
		}
    }
    
	void GetAlsData(Soup db)
	{
		db.SetNamedTag("MSig-als-fq", m_nAlsCode);
	}

	void getAlsProperties(Soup db)
	{		
		db.SetNamedTag("MSigSignal", 1); 
		db.SetNamedTag("MSig-type", "RC"); 
		GetAlsData(db);
	}

    public void GetProperties(Soup db)
    {
        if (m_bDebug) Print("GetProperties","");        
        GetPropertiesInt(db);
		if (!m_bSuveyor)
		{
			int privateStateEx = ZmvSignalExTypes.GetSignalEx(m_nLensesState, m_bPS);
			db.SetNamedTag("privateStateEx", privateStateEx);
			db.SetNamedTag("invisible", m_signal.IsInvisible());
			getAlsProperties(db);
		}
    }
	
    public void SetProperties(Soup db)
    {
        if (m_bSuveyor)
		{
			bool bNewAsset = (db.GetIndexForNamedTag("autoblock") < 0);        
			if (m_bDebug) Print("SetProperties","bNewAsset=" + bNewAsset);
			if (bNewAsset)
				setPropertiesFromNeighbor();
			else
				SetPropertiesInt(db);
		}
		else
		{
			if (m_bDebug) Print("SetProperties","");
			SetPropertiesInt(db);
		}

		m_bReady = m_bFirtStateUpdate = true;
		updateSignalStateInt(true);
    }

    public bool IsSemiautomat() 
    {
		return m_bSemiAutomatType;
    }

	public bool UseSignalType(int type)
	{
		return m_signalTypes.size() > type and m_signalTypes[type];
	}
	//#endregion
    //#region Init ========================================================================================
	Soup[] GetEffectsConfigs(Soup config)
	{
		Soup[] res = new Soup[0];
		Soup meshContainer = config.GetNamedSoup("mesh-table");
		Soup cur;
		int i, len = meshContainer.CountTags();

		for (i = 0; i < len; i++)
		{
			cur = meshContainer.GetNamedSoup(meshContainer.GetIndexedTagName(i));
			if (cur.GetIndexForNamedTag("effects") >= 0)
				res[res.size()] = cur.GetNamedSoup("effects");
		}

		return res;
	}

    void InitLenseTypes(Soup config)
    {        
		if (m_bDebug) Print("InitLenseTypes","");

        Soup[] effects = GetEffectsConfigs(config);
		Soup options = config.GetNamedSoup("extensions");
        
        m_allLenses = new ZmvLensesData();
        m_signalTypes = new ZmvLensesData[0];
        ZmvLensesData lenseCur;
        bool bR  = IsLenseInConfig(effects, ZmvLenseType.scR), 
             bW  = IsLenseInConfig(effects, ZmvLenseType.scW), 
             bWf = IsLenseInConfig(effects, ZmvLenseType.scWf),
             bB  = IsLenseInConfig(effects, ZmvLenseType.scB);
        
        //m_signalTypes[ZmvSignalType.B] = lenseCur;
        m_bContainsLensePS = bWf;
		m_bContainsLenseB = bB;
		if (bB)
        {   
			lenseCur = new ZmvLensesData();
            lenseCur.AddLense(ZmvLenseType.scB);
            //m_allLenses.AddLense(ZmvLenseType.scB);
			AddSignalType(ZmvSignalType.B, lenseCur);
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.B, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }

        if (bR)
        {        
            lenseCur = new ZmvLensesData();
            lenseCur.AddLense(ZmvLenseType.scR);
            //m_signalTypes[ZmvSignalType.R] = lenseCur;
            //m_allLenses.AddLense(ZmvLenseType.scR);
			AddSignalType(ZmvSignalType.R, lenseCur);
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.R, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }

        if (bW)
        {        
            lenseCur = new ZmvLensesData();
            lenseCur.AddLense(ZmvLenseType.scW);
			AddSignalType(ZmvSignalType.W, lenseCur);
            if (m_bDebug) Print("InitLenseTypes","ZmvSignalType.W, m_allLenses.GetLenses().size()="+m_allLenses.GetLenses().size());
        }

        if (bWf)
        {        
            m_allLenses.AddLense(ZmvLenseType.scWf);
        }

		//the lenses types of the extensions (in ZmvExtensionType order: UseMain registers RY before UseTurn needs it)
		int i, len = m_extensions.size();
		for (i = 0; i < len; i++)
		{
			if (m_extensions[i])
				m_extensions[i].InitLenses(/*config=*/config, /*effects=*/effects);
		}
    }

	void InitSignalEvents() 
	{
		m_prevSignal = processSearchNearestZmvSignal(true);
		m_signal.AddObjectEnterOrLeaveHandler();
	}

    public void Init(Asset asset)
    {
        m_asset = asset;
    }

    public void Init(ZmvSignalInterface signal, Soup config)
    {
		if (m_bDebug) Print("Init::signal", "");
        m_signal = signal;
		m_bSuveyor = (World.GetCurrentModule() == World.SURVEYOR_MODULE);
        m_blockedByTrain = null;
		Soup options = config.GetNamedSoup("extensions");
        m_bDebug = options.GetNamedTagAsBool("debug-library", false);
        m_nWaitSecProp = options.GetNamedTagAsInt("sec_wait", m_nWaitSecProp);
        m_nWaitSecRedProp = options.GetNamedTagAsInt("sec_wait_red", m_nWaitSecRedProp);
        m_bContainsRoutePointer = (config.GetNamedSoup("mesh-table").GetNamedSoup("default").GetNamedSoup("effects").GetNamedSoup("m11").CountTags() != 0);
        m_bSemiAutomatType = options.GetNamedTagAsBool("semiautomat", false);
		if (m_bSuveyor)
		{
			m_bDebug = m_bDebug or IsDebug();
			m_signal.SetDebugMode(m_bDebug);
			m_savedProperties = Constructors.NewSoup();
		}
		initExtensions(options);
        InitLenseTypes(config);

		m_bCanUseSemiRY = m_bSemiAutomatType and UseSignalType(ZmvSignalType.RY);
        if (m_bDebug) Print("Init1", "m_bSemiAutomatType="+m_bSemiAutomatType+",m_bCanUseSemiRY="+m_bCanUseSemiRY);
		InitSignalEvents();
	}
	//#endregion
};
//#endregion
