static class ZmvAls
{
	public define int ALS_0  = 0;
	public define int ALS_OC = 1;
	public define int ALS_AO = 2;
	public define int ALS_40 = 4;
	public define int ALS_60 = 6;
	public define int ALS_70 = 7;
	public define int ALS_80 = 8;

    public string GetDisplayValue(int als) 
    {
        switch (als) 
        {
            case ALS_0:  return "0";
            case ALS_OC: return "NF";
            case ALS_AO: return "A0";
            case ALS_40: return "40";
            case ALS_60: return "60";
            case ALS_70: return "70";
            case ALS_80: return "80";
            default: break;
        }
        return "---";
    }
};

static class ZmvLenseType
{
    public define string scB  = "c_blue";
    public define string scR  = "c_red";
    public define string scY  = "c_yellow";
    public define string scYd = "c_yellow_dop";
    public define string scG  = "c_green";
    public define string scW  = "c_white";
    public define string scYt = "c_yellow_turn";
    public define string scYf = "c_yellow_fr";
    public define string scWf = "c_white_invitation";
    public define string scWW = "c_white_white";
};

static class ZmvSignalType
{
    //Signal types
    public define int R   = 0;
    public define int RY  = 1;
    public define int Y   = 2;
    public define int YG  = 3;
    public define int G   = 4;
    public define int W   = 6;
    public define int YY  = 7;
    public define int YfY = 8;
    public define int WW  = 9;
    public define int B   = 10;
    public define int Off = 11;
    public define int Yf  = 12;

    public int FromString(string type) 
    {
        if (type == "R")   return R;
        if (type == "RY")  return RY;
        if (type == "Y")   return Y;
        if (type == "YG")  return YG;
        if (type == "G")   return G;
        if (type == "W")   return W;
        if (type == "YY")  return YY;
        if (type == "YfY") return YfY;
        if (type == "WW")  return WW;
        if (type == "B")   return B;
        if (type == "Off") return Off;
        if (type == "Yf")  return Yf;
        return -1;
    }
};

//Signal types for external components
static class ZmvSignalExTypes
{
    public define int BLACK = 10000;
	public define int R     = 0;
	public define int RY    = 1000;
    public define int RWf   = 1;
    public define int YY    = 2;
    public define int YYgl  = 3;
    public define int Y     = 4;
    public define int YfY   = 5;
    public define int YfYgl = 6;
    public define int G     = 7;
    public define int Gf    = 8;
    public define int Yf    = 9;
    public define int GfYgl = 10;
    public define int YYY   = 11;
	public define int YG    = 12;
    public define int B     = 100;
    public define int W     = 101;
    public define int WW    = 102;
    public define int GG    = 27;
    public define int YW    = 34;
    public define int YfW   = 39;
	
	int[] _cache = new int[0];
	
	public int GetSignalEx(int type, bool ps)
	{
		if (ps)
            return ZmvSignalExTypes.RWf;

        if (_cache.size() == 0)
		{
			_cache[ZmvSignalType.R] 	= ZmvSignalExTypes.R;
			_cache[ZmvSignalType.RY] 	= ZmvSignalExTypes.RY;
			_cache[ZmvSignalType.Y] 	= ZmvSignalExTypes.Y;				
			_cache[ZmvSignalType.YG]   = ZmvSignalExTypes.YG;
			_cache[ZmvSignalType.G] 	= ZmvSignalExTypes.G;
			_cache[ZmvSignalType.W] 	= ZmvSignalExTypes.W;
			_cache[ZmvSignalType.YY] 	= ZmvSignalExTypes.YY;
			_cache[ZmvSignalType.YfY] 	= ZmvSignalExTypes.YfY;
			_cache[ZmvSignalType.WW] 	= ZmvSignalExTypes.WW;
			_cache[ZmvSignalType.B] 	= ZmvSignalExTypes.B;
			_cache[ZmvSignalType.Off] 	= ZmvSignalExTypes.BLACK;
			_cache[ZmvSignalType.Yf] 	= ZmvSignalExTypes.Yf;
		}
		if (type >= 0 and _cache.size() > type) return _cache[type];
		return ZmvSignalExTypes.R;					
	}
};
